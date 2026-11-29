// Server layouts used by /aisetup.
// access: public | readonly-public | staff
// type:   text | voice | announcement (announcement falls back to text if the server isn't a Community server)
// Template flags: selfRoles (adds pick-your-roles panel), tickets (adds a ticket category and panel)

const STAFF_ROLE = { key: 'staff', name: 'Staff', color: 0xe74c3c, hoist: true, staff: true };

const text = (name, emoji, access, topic) => ({ name, emoji, access, topic });
const voice = (name, emoji, access = 'public') => ({ name, emoji, type: 'voice', access });
const news = (name, emoji, access, topic) => ({ name, emoji, type: 'announcement', access, topic });

const startHere = {
  name: 'START HERE',
  emoji: '📌',
  channels: [
    text('welcome', '👋', 'readonly-public', 'Welcome! Read the rules, then jump in.'),
    text('rules', '📜', 'readonly-public', 'Follow these rules or face a timeout, kick or ban.'),
    news('announcements', '📢', 'readonly-public', 'News and updates.'),
    text('get-roles', '🎭', 'readonly-public', 'Pick your ping roles and name color.'),
  ],
};

const staffArea = {
  name: 'STAFF',
  emoji: '🛡️',
  channels: [
    text('staff-chat', '💬', 'staff', 'Staff only.'),
    text('staff-commands', '🤖', 'staff', 'Run bot commands here.'),
    text('mod-log', '📋', 'staff', 'Moderation notes, ticket transcripts and ratings.'),
    voice('Staff Room', '🔒', 'staff'),
  ],
};

const ticketCategory = { name: 'TICKETS', emoji: '🎫' };

export const TEMPLATES = {
  store: {
    label: 'Store and community',
    blurb: 'Sales, giveaways, vouches and support tickets.',
    store: true,
    selfRoles: true,
    tickets: true,
    ticketCategory,
    roles: [STAFF_ROLE, { key: 'customer', name: 'Customer', color: 0xf1c40f, hoist: true }],
    categories: [
      startHere,
      {
        name: 'STORE', emoji: '🛒',
        channels: [
          text('sales', '💸', 'readonly-public', 'Deals and discount codes.'),
          text('store-updates', '🆕', 'readonly-public', 'New products and restocks.'),
          text('giveaways', '🎁', 'readonly-public', 'Free stuff. Good luck!'),
          text('vouches', '⭐', 'public', 'Bought something? Leave a vouch with /vouch.'),
        ],
      },
      {
        name: 'SUPPORT', emoji: '🎫',
        channels: [
          text('support', '🛟', 'readonly-public', 'Need help? Use the menu below to open a private ticket.'),
          text('faq', '❓', 'readonly-public', 'Answers to common questions.'),
          text('bug-reports', '🐛', 'public', 'Something broken? Tell us.'),
        ],
      },
      {
        name: 'COMMUNITY', emoji: '💬',
        channels: [
          text('general', '💬', 'public', 'Talk about anything.'),
          text('media', '📸', 'public', 'Clips, screenshots and memes.'),
          text('suggestions', '💡', 'public', 'Ideas for the server or store.'),
          text('bot-commands', '🤖', 'public', 'Bot commands go here.'),
          voice('Lounge', '🔊'),
          voice('Hangout', '🎧'),
        ],
      },
      staffArea,
    ],
  },

  gaming: {
    label: 'Gaming community',
    blurb: 'Squad finding, clips, game chat and voice rooms.',
    selfRoles: true,
    roles: [STAFF_ROLE, { key: 'gamer', name: 'Gamer', color: 0x9b59b6, hoist: false }],
    categories: [
      startHere,
      {
        name: 'GENERAL', emoji: '💬',
        channels: [
          text('general', '💬', 'public', 'Talk about anything.'),
          text('introductions', '👤', 'public', 'Say hi and tell us what you play.'),
          text('memes', '😂', 'public', 'Keep it fun.'),
          text('bot-commands', '🤖', 'public', 'Bot commands go here.'),
        ],
      },
      {
        name: 'GAMING', emoji: '🎮',
        channels: [
          text('game-chat', '🕹️', 'public', 'What are you playing?'),
          text('looking-for-squad', '🤝', 'public', 'Find people to play with.'),
          text('clips', '🎬', 'public', 'Your best plays.'),
          text('game-news', '📰', 'readonly-public', 'Updates from the gaming world.'),
        ],
      },
      {
        name: 'VOICE', emoji: '🔊',
        channels: [voice('Lounge', '🛋️'), voice('Squad 1', '🎮'), voice('Squad 2', '🎮'), voice('Streaming', '📺')],
      },
      staffArea,
    ],
  },

  esports: {
    label: 'Esports team',
    blurb: 'Roster, scrims, strategy and match results, with team voice rooms.',
    selfRoles: true,
    roles: [STAFF_ROLE, { key: 'player', name: 'Player', color: 0xe67e22, hoist: true }, { key: 'coach', name: 'Coach', color: 0x1abc9c, hoist: true }],
    categories: [
      startHere,
      {
        name: 'TEAM', emoji: '🏆',
        channels: [
          text('roster', '📋', 'readonly-public', 'Current players and roles.'),
          text('schedule', '📅', 'readonly-public', 'Practice times and match days.'),
          text('match-results', '🥇', 'readonly-public', 'Scores and highlights.'),
          text('scrim-requests', '⚔️', 'public', 'Find teams to scrim.'),
        ],
      },
      {
        name: 'STRATEGY', emoji: '🧠',
        channels: [
          text('strategy', '🗺️', 'public', 'Tactics and plans.'),
          text('vod-review', '🎞️', 'public', 'Review matches and clips.'),
          text('general', '💬', 'public', 'Talk about anything.'),
        ],
      },
      { name: 'VOICE', emoji: '🔊', channels: [voice('Team Comms', '🎙️'), voice('Scrim Room', '⚔️'), voice('Lounge', '🛋️')] },
      staffArea,
    ],
  },

  creator: {
    label: 'Creator and streamer',
    blurb: 'Stream alerts, clips, fan art and a community space for your viewers.',
    selfRoles: true,
    roles: [STAFF_ROLE, { key: 'subscriber', name: 'Supporter', color: 0xff69b4, hoist: true }],
    categories: [
      startHere,
      {
        name: 'CHANNEL', emoji: '🎥',
        channels: [
          text('stream-alerts', '🔴', 'readonly-public', 'Go-live alerts and schedule changes.'),
          text('schedule', '📅', 'readonly-public', 'When the next stream is.'),
          text('clips', '🎬', 'public', 'Best moments from the channel.'),
          text('fan-art', '🎨', 'public', 'Art made by the community.'),
        ],
      },
      {
        name: 'COMMUNITY', emoji: '💬',
        channels: [
          text('general', '💬', 'public', 'Talk about anything.'),
          text('memes', '😂', 'public', 'Keep it fun.'),
          text('suggestions', '💡', 'public', 'Ideas for streams and content.'),
          text('bot-commands', '🤖', 'public', 'Bot commands go here.'),
          voice('Lounge', '🛋️'),
          voice('Watch Party', '📺'),
        ],
      },
      staffArea,
    ],
  },

  marketplace: {
    label: 'Marketplace and trading',
    blurb: 'Listings, requests, vouches and tickets for deals, with safety rules built in.',
    selfRoles: true,
    tickets: true,
    ticketCategory,
    roles: [STAFF_ROLE, { key: 'trusted', name: 'Trusted Trader', color: 0xf1c40f, hoist: true }],
    categories: [
      startHere,
      {
        name: 'MARKET', emoji: '🏪',
        channels: [
          text('listings', '📦', 'public', 'Post what you are selling.'),
          text('requests', '🔎', 'public', 'Post what you are looking for.'),
          text('vouches', '⭐', 'public', 'Finished a deal? Leave a vouch with /vouch.'),
          text('scam-alerts', '🚨', 'readonly-public', 'Known scammers and safety warnings.'),
        ],
      },
      {
        name: 'SUPPORT', emoji: '🎫',
        channels: [
          text('support', '🛟', 'readonly-public', 'Dispute or need help? Open a private ticket below.'),
          text('faq', '❓', 'readonly-public', 'Answers to common questions.'),
        ],
      },
      { name: 'COMMUNITY', emoji: '💬', channels: [text('general', '💬', 'public', 'Talk about anything.'), text('bot-commands', '🤖', 'public', 'Bot commands go here.'), voice('Lounge', '🛋️')] },
      staffArea,
    ],
  },

  roleplay: {
    label: 'Roleplay',
    blurb: 'Lore, character sheets, in-character scenes and out-of-character chat.',
    selfRoles: true,
    roles: [STAFF_ROLE, { key: 'rper', name: 'Roleplayer', color: 0x9b59b6, hoist: true }],
    categories: [
      startHere,
      {
        name: 'LORE', emoji: '📖',
        channels: [
          text('world-lore', '🌍', 'readonly-public', 'The world and its history.'),
          text('character-sheets', '🧾', 'public', 'Post your character sheet.'),
          text('applications', '📝', 'public', 'Apply for roles and factions.'),
        ],
      },
      {
        name: 'IN CHARACTER', emoji: '🎭',
        channels: [
          text('tavern', '🍺', 'public', 'Open scene. Stay in character.'),
          text('market-square', '🛍️', 'public', 'Open scene. Stay in character.'),
          text('adventure', '⚔️', 'public', 'Quests and story events.'),
        ],
      },
      {
        name: 'OUT OF CHARACTER', emoji: '💬',
        channels: [text('ooc-chat', '💬', 'public', 'Talk as yourself.'), text('bot-commands', '🤖', 'public', 'Bot commands go here.'), voice('Table Talk', '🎲')],
      },
      staffArea,
    ],
  },

  study: {
    label: 'Study group',
    blurb: 'Subject channels, quiet study rooms, resources and a homework help desk.',
    selfRoles: true,
    roles: [STAFF_ROLE, { key: 'tutor', name: 'Tutor', color: 0x3498db, hoist: true }],
    categories: [
      startHere,
      {
        name: 'STUDY', emoji: '📚',
        channels: [
          text('resources', '🔖', 'readonly-public', 'Useful links, notes and guides.'),
          text('homework-help', '🙋', 'public', 'Ask questions here.'),
          text('math', '➗', 'public', 'Math help and talk.'),
          text('science', '🔬', 'public', 'Science help and talk.'),
          text('writing', '✍️', 'public', 'Essays and writing feedback.'),
          text('goals', '🎯', 'public', 'Share what you plan to get done.'),
        ],
      },
      { name: 'COMMUNITY', emoji: '💬', channels: [text('general', '💬', 'public', 'Talk about anything.'), text('bot-commands', '🤖', 'public', 'Bot commands go here.')] },
      { name: 'VOICE', emoji: '🔊', channels: [voice('Quiet Study 1', '🤫'), voice('Quiet Study 2', '🤫'), voice('Group Study', '👥'), voice('Break Room', '☕')] },
      staffArea,
    ],
  },

  hangout: {
    label: 'Chill hangout',
    blurb: 'A simple friendly server: chat, pics, music and voice lounges. Open to everyone.',
    selfRoles: true,
    roles: [STAFF_ROLE, { key: 'member', name: 'Member', color: 0x3498db, hoist: false }],
    categories: [
      {
        name: 'INFO', emoji: '📌',
        channels: [
          text('welcome', '👋', 'readonly-public', 'Welcome in!'),
          text('rules', '📜', 'readonly-public', 'Be kind. Have fun.'),
          news('announcements', '📢', 'readonly-public', 'News and updates.'),
          text('get-roles', '🎭', 'readonly-public', 'Pick your ping roles and name color.'),
        ],
      },
      {
        name: 'CHAT', emoji: '💬',
        channels: [
          text('general', '💬', 'public', 'Talk about anything.'),
          text('pics', '📷', 'public', 'Share photos.'),
          text('memes', '😂', 'public', 'Keep it fun.'),
          text('music', '🎵', 'public', 'Share songs.'),
          voice('Lounge', '🔊', 'public'),
          voice('Chill Room', '🎧', 'public'),
        ],
      },
      staffArea,
    ],
  },

  support: {
    label: 'Support desk',
    blurb: 'A help server with a ticket system, FAQ and status updates.',
    selfRoles: true,
    tickets: true,
    ticketCategory,
    roles: [STAFF_ROLE],
    categories: [
      startHere,
      {
        name: 'HELP', emoji: '🛟',
        channels: [
          text('faq', '❓', 'readonly-public', 'Answers to common questions.'),
          text('support', '🛟', 'readonly-public', 'Need help? Use the menu below to open a private ticket.'),
          text('status', '📡', 'readonly-public', 'Outages, maintenance and fixes.'),
          text('feedback', '💡', 'public', 'Tell us how we are doing.'),
        ],
      },
      { name: 'COMMUNITY', emoji: '💬', channels: [text('general', '💬', 'public', 'Talk about anything.'), text('bot-commands', '🤖', 'public', 'Bot commands go here.')] },
      staffArea,
    ],
  },
};
