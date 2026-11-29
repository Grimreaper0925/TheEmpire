import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  MessageFlags,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  RoleSelectMenuBuilder,
  UserSelectMenuBuilder,
  ComponentType,
} from 'discord.js';
import { createEmbed } from '../../utils/embeds.js';
import { logger } from '../../utils/logger.js';
import { AUDIENCES, AUDIENCE_LABELS, MAX_ROLES, apply, plan, resolveTargets, roleProblem, running } from '../../services/massRole.js';

const TIMEOUT = 10 * 60 * 1000;

function dashboard(state, guild) {
  const roles = state.roleIds.map((id) => `<@&${id}>`).join(' ') || '_none picked yet_';
  const people =
    state.audience === 'selected'
      ? state.userIds.length ? state.userIds.map((id) => `<@${id}>`).join(' ') : '_none picked yet_'
      : `${AUDIENCE_LABELS[state.audience]} (${guild.memberCount} members in the server)`;

  const embed = createEmbed({
    title: 'Mass role dashboard',
    description: [
      `**Action:** ${state.mode === 'add' ? 'Give roles' : 'Remove roles'}`,
      `**Roles:** ${roles}`,
      `**Who:** ${state.audience === 'selected' ? 'Only the members I pick' : AUDIENCE_LABELS[state.audience]}`,
      `**Members:** ${people}`,
      '',
      'Pick roles and members below, then press **Review**. Nothing changes until you confirm.',
    ].join('\n'),
  });

  const roleMenu = new RoleSelectMenuBuilder().setCustomId('mr_roles').setPlaceholder('Pick up to 5 roles').setMinValues(1).setMaxValues(MAX_ROLES);
  if (state.roleIds.length) roleMenu.setDefaultRoles(state.roleIds);

  const rows = [new ActionRowBuilder().addComponents(roleMenu)];

  if (state.audience === 'selected') {
    const userMenu = new UserSelectMenuBuilder().setCustomId('mr_users').setPlaceholder('Pick up to 25 members').setMinValues(1).setMaxValues(25);
    if (state.userIds.length) userMenu.setDefaultUsers(state.userIds);
    rows.push(new ActionRowBuilder().addComponents(userMenu));
  }

  rows.push(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('mr_mode').setLabel(state.mode === 'add' ? 'Mode: Give' : 'Mode: Remove').setStyle(state.mode === 'add' ? ButtonStyle.Success : ButtonStyle.Danger),
      new ButtonBuilder().setCustomId('mr_who').setLabel('Change who').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('mr_review').setLabel('Review').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('mr_cancel').setLabel('Close').setStyle(ButtonStyle.Secondary)
    )
  );
  return { content: '', embeds: [embed], components: rows };
}

function confirmView(state, summary) {
  const verb = state.mode === 'add' ? 'give' : 'remove';
  const embed = createEmbed({
    title: 'Confirm',
    description: [
      `I will **${verb}** ${state.roleIds.map((id) => `<@&${id}>`).join(' ')} ${state.mode === 'add' ? 'to' : 'from'} **${summary.changes.length}** member${summary.changes.length === 1 ? '' : 's'}.`,
      summary.alreadyDone ? `${summary.alreadyDone} already ${state.mode === 'add' ? 'have' : 'do not have'} the role${state.roleIds.length > 1 ? 's' : ''} and will be skipped.` : '',
      summary.changes.length > 50 ? `This will take roughly ${Math.ceil(summary.changes.length / 150)} minute(s). Keep this window open.` : '',
    ].filter(Boolean).join('\n'),
  });
  return {
    content: '',
    embeds: [embed],
    components: [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('mr_go').setLabel(`Yes, ${verb} now`).setStyle(state.mode === 'add' ? ButtonStyle.Success : ButtonStyle.Danger),
        new ButtonBuilder().setCustomId('mr_back').setLabel('Back').setStyle(ButtonStyle.Secondary)
      ),
    ],
  };
}

export default {
  data: new SlashCommandBuilder()
    .setName('massrole')
    .setDescription('Dashboard to give or remove roles for everyone or only members you pick')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .setDMPermission(false),

  async execute(interaction) {
    const { guild } = interaction;

    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageRoles)) {
      return interaction.reply({ content: 'You need the **Manage Roles** permission to use `/massrole`.', flags: MessageFlags.Ephemeral });
    }
    if (!guild.members.me?.permissions.has(PermissionFlagsBits.ManageRoles)) {
      return interaction.reply({ content: 'I need the **Manage Roles** permission first.', flags: MessageFlags.Ephemeral });
    }
    if (running.has(guild.id)) {
      return interaction.reply({ content: 'A mass role change is already running in this server. Wait for it to finish.', flags: MessageFlags.Ephemeral });
    }

    const state = { mode: 'add', audience: 'selected', roleIds: [], userIds: [] };
    const message = await interaction.reply({ ...dashboard(state, guild), flags: MessageFlags.Ephemeral, fetchReply: true });
    const invoker = interaction.member;
    let stop = false;

    const collector = message.createMessageComponentCollector({ filter: (i) => i.user.id === interaction.user.id, time: TIMEOUT });

    collector.on('collect', async (i) => {
      try {
        switch (i.customId) {
          case 'mr_roles':
            state.roleIds = i.values;
            return i.update(dashboard(state, guild));
          case 'mr_users':
            state.userIds = i.values;
            return i.update(dashboard(state, guild));
          case 'mr_mode':
            state.mode = state.mode === 'add' ? 'remove' : 'add';
            return i.update(dashboard(state, guild));
          case 'mr_who':
            state.audience = AUDIENCES[(AUDIENCES.indexOf(state.audience) + 1) % AUDIENCES.length];
            return i.update(dashboard(state, guild));
          case 'mr_back':
            return i.update(dashboard(state, guild));
          case 'mr_cancel':
            collector.stop('closed');
            return i.update({ content: 'Closed. Nothing was changed.', embeds: [], components: [] });

          case 'mr_review': {
            if (!state.roleIds.length) return i.reply({ content: 'Pick at least one role first.', flags: MessageFlags.Ephemeral });
            if (state.audience === 'selected' && !state.userIds.length) return i.reply({ content: 'Pick at least one member, or press **Change who** to target everyone.', flags: MessageFlags.Ephemeral });

            await i.deferUpdate();
            const roles = state.roleIds.map((id) => guild.roles.cache.get(id));
            const problems = roles.map((r) => roleProblem(r, guild, invoker)).filter(Boolean);
            if (problems.length) return i.editReply({ ...dashboard(state, guild), content: `Cannot continue:\n- ${problems.join('\n- ')}` });

            const targets = await resolveTargets(guild, state.audience, state.userIds);
            const summary = plan(targets, roles, state.mode);
            if (!summary.changes.length) return i.editReply({ ...dashboard(state, guild), content: 'Nothing to do. Everyone in that group is already set.' });
            state.summary = summary;
            return i.editReply(confirmView(state, summary));
          }

          case 'mr_go': {
            if (running.has(guild.id)) return i.reply({ content: 'Another run is already in progress.', flags: MessageFlags.Ephemeral });
            const summary = state.summary;
            if (!summary) return i.update(dashboard(state, guild));

            running.add(guild.id);
            stop = false;
            collector.stop('running'); // no more clicks; the run owns the message now
            await i.update({ content: `Working... 0/${summary.changes.length}`, embeds: [], components: [] });

            const roles = state.roleIds.map((id) => guild.roles.cache.get(id));
            const reason = `/massrole by ${interaction.user.tag}`;
            let last = 0;
            try {
              const result = await apply(summary.changes, state.mode, reason, async (n, total) => {
                if (Date.now() - last < 4000) return;
                last = Date.now();
                await i.editReply({ content: `Working... ${n}/${total}` }).catch(() => {});
              }, () => stop);

              const lines = [
                `${state.mode === 'add' ? 'Gave' : 'Removed'} ${roles.map((r) => r.name).join(', ')} ${state.mode === 'add' ? 'to' : 'from'} **${result.done}** member${result.done === 1 ? '' : 's'}.`,
              ];
              if (summary.alreadyDone) lines.push(`Skipped ${summary.alreadyDone} who were already set.`);
              if (result.failed.length) lines.push(`Failed for ${result.failed.length}: ${result.failed.slice(0, 5).map((f) => f.tag).join(', ')}${result.failed.length > 5 ? '...' : ''}`);
              const text = lines.join('\n');
              await i.editReply({ content: text }).catch(() => interaction.channel?.send({ content: `${interaction.user}, ${text}`, allowedMentions: { users: [interaction.user.id] } }).catch(() => {}));
              logger.info('massrole finished', { guildId: guild.id, userId: interaction.user.id, done: result.done, failed: result.failed.length, mode: state.mode });
            } catch (error) {
              logger.error('massrole failed', { error: error.message });
              await i.editReply({ content: `Stopped early: ${error.message}` }).catch(() => {});
            } finally {
              running.delete(guild.id);
            }
            return;
          }
        }
      } catch (error) {
        logger.warn('massrole interaction error', { error: error.message });
      }
    });

    collector.on('end', (_c, reason) => {
      if (reason === 'time') interaction.editReply({ content: 'This dashboard timed out. Run `/massrole` again.', embeds: [], components: [] }).catch(() => {});
    });
  },
};
