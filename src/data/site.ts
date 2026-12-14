/**
 * Site-wide configuration.
 * Keep this as the single source of truth for brand/SEO defaults.
 */
export const SITE = {
  name: 'NU Exam Routine',
  nameBn: 'এনইউ পরীক্ষার রুটিন',
  fullName: 'National University Exam Routine Bangladesh',
  fullNameBn: 'জাতীয় বিশ্ববিদ্যালয় পরীক্ষার রুটিন বাংলাদেশ',
  tagline: 'Exam routines, countdowns, and department-wise schedules for National University Bangladesh.',
  taglineBn: 'জাতীয় বিশ্ববিদ্যালয়ের পরীক্ষার রুটিন, কাউন্টডাউন এবং ডিপার্টমেন্টভিত্তিক সময়সূচি।',
  // Default canonical origin. Astro also reads SITE env; keep in sync with astro.config.mjs.
  url: (import.meta.env.SITE as string) || 'https://nu-exam-routine.perfect-prompt.app',
  locale: 'en_BD',
  localeBn: 'bn_BD',
  themeColor: '#D4FF00',
  backgroundColor: '#F6F1E7',
  // Default social image (also placed in /public)
  defaultOgImage: '/og-image.png',
  // The routine shown on the home page by default (must match a routine JSON id).
  featuredRoutineId: 'honours-4th-year-2025',
  // Default department when no selection is made.
  defaultDepartmentId: 'accounting',
  // Contact / attribution (shown in footer)
  author: {
    name: 'Al Noman Dhoni',
    url: 'https://github.com/nomandhoni-cs',
  },
  repo: {
    url: 'https://github.com/nomandhoni-cs/nu-exam-routine',
  },
  // Official NU links
  officialLinks: {
    nuHome: 'https://www.nu.ac.bd/',
    nuNotices: 'https://www.nu.ac.bd/recent-notice.php',
    nuExams: 'https://www.nu.ac.bd/recent-notice.php?notice_category=42&faculty_id=&dept_id=',
  },
} as const;

export type SiteConfig = typeof SITE;
