// Site-wide information. 

export const site = {
  name: 'A Yuzer',
  url: 'https://imayuzer.com',
  tagline: "It's All About The Y",
  subtagline: 'Making maths more manageable.',
  description:
    'Short, clear maths videos that explain the why, not just the how. KS3, GCSE, A-Level, Further Maths and SAT.',
  socials: [
    { name: 'YouTube', handle: '@imayuzer', url: 'https://www.youtube.com/@imayuzer' },
    { name: 'TikTok', handle: '@imayuzer', url: 'https://www.tiktok.com/@imayuzer' },
  ],
};

// Main menu. "Videos" gets its own panel, built from levels.json.
export const nav = [
  { label: 'Home', href: '/' },
  { label: 'Videos', href: '/videos' },
  { label: 'Blog', href: '/blog' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
];

// Footer menu: the main menu, plus FAQs (which jumps to the FAQs under the Contact page's form).
export const footerNav = nav.concat([{ label: 'FAQs', href: '/contact#faqs' }]);
