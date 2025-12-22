import { Request, Response } from 'express';

/**
 * Safety tips and nudges for users
 * Provides context-aware safety information during various app interactions
 */

export interface SafetyTip {
  id: string;
  category: 'meeting' | 'payment' | 'communication' | 'general' | 'listing';
  title: string;
  message: string;
  priority: 'high' | 'medium' | 'low';
  icon: string;
}

// Comprehensive safety tips database
const SAFETY_TIPS: SafetyTip[] = [
  // Meeting Safety
  {
    id: 'meet-1',
    category: 'meeting',
    title: 'Meet in Public',
    message: 'Always meet in a well-lit, public place on campus like the library, student center, or cafeteria.',
    priority: 'high',
    icon: '📍',
  },
  {
    id: 'meet-2',
    category: 'meeting',
    title: 'Bring a Friend',
    message: 'Consider bringing a friend to meet-ups, especially for higher-value items.',
    priority: 'medium',
    icon: '👥',
  },
  {
    id: 'meet-3',
    category: 'meeting',
    title: 'Daytime Meetings',
    message: 'Schedule meet-ups during daylight hours when possible.',
    priority: 'medium',
    icon: '☀️',
  },
  {
    id: 'meet-4',
    category: 'meeting',
    title: 'Tell Someone',
    message: 'Let a friend or roommate know where you\'re going and who you\'re meeting.',
    priority: 'high',
    icon: '📱',
  },
  {
    id: 'meet-5',
    category: 'meeting',
    title: 'Trust Your Instincts',
    message: 'If something feels off, it\'s okay to cancel or reschedule the meet-up.',
    priority: 'high',
    icon: '🚨',
  },

  // Payment Safety
  {
    id: 'pay-1',
    category: 'payment',
    title: 'Cash is King',
    message: 'Cash transactions are safest. Count it before handing over the item.',
    priority: 'high',
    icon: '💵',
  },
  {
    id: 'pay-2',
    category: 'payment',
    title: 'Avoid Wire Transfers',
    message: 'Never use wire transfers or payment methods that can\'t be reversed.',
    priority: 'high',
    icon: '🚫',
  },
  {
    id: 'pay-3',
    category: 'payment',
    title: 'Inspect Before Paying',
    message: 'Always inspect items thoroughly before completing payment.',
    priority: 'medium',
    icon: '🔍',
  },
  {
    id: 'pay-4',
    category: 'payment',
    title: 'No Deposits',
    message: 'Be wary of sellers asking for deposits before meeting in person.',
    priority: 'high',
    icon: '⚠️',
  },

  // Communication Safety
  {
    id: 'comm-1',
    category: 'communication',
    title: 'Keep it In-App',
    message: 'Keep conversations within UniXchange to maintain a record and your privacy.',
    priority: 'medium',
    icon: '💬',
  },
  {
    id: 'comm-2',
    category: 'communication',
    title: 'Protect Personal Info',
    message: 'Don\'t share your home address, class schedule, or financial information.',
    priority: 'high',
    icon: '🔒',
  },
  {
    id: 'comm-3',
    category: 'communication',
    title: 'Report Suspicious Behavior',
    message: 'Report users who seem pushy, aggressive, or make you uncomfortable.',
    priority: 'high',
    icon: '🚩',
  },

  // Listing Safety
  {
    id: 'list-1',
    category: 'listing',
    title: 'Accurate Descriptions',
    message: 'Be honest in your listing descriptions to avoid disputes.',
    priority: 'medium',
    icon: '📝',
  },
  {
    id: 'list-2',
    category: 'listing',
    title: 'Clear Photos',
    message: 'Include clear photos showing the item\'s actual condition, including any defects.',
    priority: 'medium',
    icon: '📸',
  },
  {
    id: 'list-3',
    category: 'listing',
    title: 'Fair Pricing',
    message: 'Research similar items to set a fair price for both you and the buyer.',
    priority: 'low',
    icon: '💰',
  },
  {
    id: 'list-4',
    category: 'listing',
    title: 'Too Good to be True',
    message: 'Extremely low prices may indicate scams or issues with the item.',
    priority: 'high',
    icon: '⚡',
  },

  // General Safety
  {
    id: 'gen-1',
    category: 'general',
    title: 'Verify Student Status',
    message: 'All UniXchange users are verified students. Look for the verified badge.',
    priority: 'medium',
    icon: '✅',
  },
  {
    id: 'gen-2',
    category: 'general',
    title: 'Check Reviews',
    message: 'Review the seller\'s reputation score and past ratings before transacting.',
    priority: 'medium',
    icon: '⭐',
  },
  {
    id: 'gen-3',
    category: 'general',
    title: 'Campus Security',
    message: 'Save campus security\'s number. Don\'t hesitate to call if you feel unsafe.',
    priority: 'high',
    icon: '🛡️',
  },
];

/**
 * Get safety tips for a specific context
 */
export const getSafetyTips = (req: Request, res: Response): void => {
  const { context, limit = 5 } = req.query;

  let tips: SafetyTip[] = [...SAFETY_TIPS];

  // Filter by context/category if specified
  if (context && typeof context === 'string') {
    const categories = context.split(',') as SafetyTip['category'][];
    tips = tips.filter(tip => categories.includes(tip.category));
  }

  // Sort by priority (high first)
  const priorityOrder = { high: 0, medium: 1, low: 2 };
  tips.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

  // Limit results
  const limitNum = Math.min(parseInt(limit as string) || 5, 20);
  tips = tips.slice(0, limitNum);

  res.json({
    success: true,
    data: tips,
  });
};

/**
 * Get a random safety tip (for displaying in UI)
 */
export const getRandomSafetyTip = (req: Request, res: Response): void => {
  const { category } = req.query;

  let tips = [...SAFETY_TIPS];

  if (category && typeof category === 'string') {
    tips = tips.filter(tip => tip.category === category);
  }

  if (tips.length === 0) {
    res.json({
      success: true,
      data: null,
    });
    return;
  }

  const randomTip = tips[Math.floor(Math.random() * tips.length)];

  res.json({
    success: true,
    data: randomTip,
  });
};

/**
 * Get safety nudge for a specific action
 */
export const getSafetyNudge = (req: Request, res: Response): void => {
  const { action } = req.params;

  // Context-specific nudges
  const nudges: Record<string, SafetyTip[]> = {
    // When viewing a listing
    'view_listing': SAFETY_TIPS.filter(t => 
      ['list-4', 'gen-2'].includes(t.id)
    ),
    
    // When starting a chat
    'start_chat': SAFETY_TIPS.filter(t => 
      ['comm-1', 'comm-2'].includes(t.id)
    ),
    
    // When creating a reservation
    'create_reservation': SAFETY_TIPS.filter(t => 
      ['meet-1', 'meet-4', 'pay-1'].includes(t.id)
    ),
    
    // When accepting a reservation
    'accept_reservation': SAFETY_TIPS.filter(t => 
      ['meet-1', 'meet-3', 'pay-3'].includes(t.id)
    ),
    
    // When going to meet
    'before_meeting': SAFETY_TIPS.filter(t => 
      t.category === 'meeting'
    ),
    
    // When completing a transaction
    'complete_transaction': SAFETY_TIPS.filter(t => 
      ['pay-1', 'pay-3', 'gen-3'].includes(t.id)
    ),
    
    // When creating a listing
    'create_listing': SAFETY_TIPS.filter(t => 
      t.category === 'listing'
    ),
  };

  const relevantNudges = nudges[action] || [];
  
  // Return one random nudge from the relevant ones
  const nudge = relevantNudges.length > 0 
    ? relevantNudges[Math.floor(Math.random() * relevantNudges.length)]
    : null;

  res.json({
    success: true,
    data: nudge,
  });
};

/**
 * Get all safety categories with tip counts
 */
export const getSafetyCategories = (req: Request, res: Response): void => {
  const categories = [
    { id: 'meeting', name: 'Meeting Safety', icon: '📍', count: 0 },
    { id: 'payment', name: 'Payment Safety', icon: '💵', count: 0 },
    { id: 'communication', name: 'Communication Safety', icon: '💬', count: 0 },
    { id: 'listing', name: 'Listing Tips', icon: '📝', count: 0 },
    { id: 'general', name: 'General Safety', icon: '🛡️', count: 0 },
  ];

  // Count tips per category
  for (const tip of SAFETY_TIPS) {
    const cat = categories.find(c => c.id === tip.category);
    if (cat) cat.count++;
  }

  res.json({
    success: true,
    data: categories,
  });
};

// Export all tips for use in notifications
export const getAllSafetyTips = (): SafetyTip[] => SAFETY_TIPS;

export default {
  getSafetyTips,
  getRandomSafetyTip,
  getSafetyNudge,
  getSafetyCategories,
  getAllSafetyTips,
};
