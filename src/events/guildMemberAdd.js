import { Events } from 'discord.js';
import { logger } from '../utils/logger.js';
import { handleRaidJoin } from '../services/automodService.js';

export default {
    name: Events.GuildMemberAdd,
    async execute(member, client) {
        // 1. Block bots immediately
        if (member.user.bot) return;

        // Raid protection can remove the member as they join.
        await handleRaidJoin(member).catch((error) => { logger.warn('Raid check failed', { error: error.message }); return false; });
    }
};
