import { PermissionFlagsBits } from 'discord.js';

export const MAX_ROLES = 5;
export const AUDIENCES = ['selected', 'everyone', 'humans', 'bots', 'noroles'];
export const AUDIENCE_LABELS = {
  selected: 'Only the members I pick',
  everyone: 'Everyone (humans and bots)',
  humans: 'All humans (no bots)',
  bots: 'All bots only',
  noroles: 'Humans with no roles yet',
};

export const running = new Set(); // guild ids with a run in progress

const RISKY_PERMS = [
  PermissionFlagsBits.Administrator,
  PermissionFlagsBits.ManageGuild,
  PermissionFlagsBits.ManageRoles,
  PermissionFlagsBits.ManageChannels,
  PermissionFlagsBits.BanMembers,
  PermissionFlagsBits.KickMembers,
  PermissionFlagsBits.ManageWebhooks,
  PermissionFlagsBits.MentionEveryone,
];

/** Returns a reason string if this role can't be used, otherwise null. */
export function roleProblem(role, guild, invoker) {
  if (!role) return 'That role no longer exists.';
  if (role.id === guild.id) return '@everyone cannot be handed out.';
  if (role.managed) return `${role.name} is managed by an integration or bot and cannot be assigned.`;
  if (!role.editable) return `${role.name} is above my highest role. Move my role higher in Server Settings > Roles.`;

  const isOwner = guild.ownerId === invoker.id;
  if (!isOwner && invoker.roles.highest.comparePositionTo(role) <= 0) {
    return `${role.name} is not below your highest role, so you cannot hand it out.`;
  }

  const isAdmin = invoker.permissions.has(PermissionFlagsBits.Administrator);
  if (!isOwner && !isAdmin && RISKY_PERMS.some((p) => role.permissions.has(p))) {
    return `${role.name} has powerful permissions. Only Administrators can hand it out in bulk.`;
  }
  return null;
}

/** Work out which members the run applies to. */
export async function resolveTargets(guild, audience, pickedIds) {
  if (audience === 'selected') {
    const found = [];
    for (const id of pickedIds) {
      const member = guild.members.cache.get(id) || (await guild.members.fetch(id).catch(() => null));
      if (member) found.push(member);
    }
    return found;
  }
  const all = await guild.members.fetch();
  const list = [...all.values()];
  if (audience === 'humans') return list.filter((m) => !m.user.bot);
  if (audience === 'bots') return list.filter((m) => m.user.bot);
  if (audience === 'noroles') return list.filter((m) => !m.user.bot && m.roles.cache.size <= 1); // only @everyone
  return list;
}

/** Split targets into who needs a change and who is already fine. */
export function plan(targets, roles, mode) {
  const changes = [];
  let alreadyDone = 0;
  for (const member of targets) {
    const needed = roles.filter((r) => (mode === 'add' ? !member.roles.cache.has(r.id) : member.roles.cache.has(r.id)));
    if (needed.length) changes.push({ member, roles: needed });
    else alreadyDone++;
  }
  return { changes, alreadyDone };
}

/** Apply the changes with a few requests in flight at once (discord.js still queues around Discord's rate limits). */
export const CONCURRENCY = 5;

export async function apply(changes, mode, reason, onProgress, shouldStop = () => false) {
  let done = 0;
  let finished = 0;
  let next = 0;
  const failed = [];

  async function worker() {
    while (!shouldStop()) {
      const index = next++;
      if (index >= changes.length) return;
      const { member, roles } = changes[index];
      try {
        if (mode === 'add') await member.roles.add(roles, reason);
        else await member.roles.remove(roles, reason);
        done++;
      } catch (error) {
        failed.push({ id: member.id, tag: member.user?.tag || member.id, error: error.message });
      }
      finished++;
      if (finished % 10 === 0) await onProgress?.(finished, changes.length);
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, changes.length) }, worker));
  return { done, failed, stopped: finished < changes.length };
}
