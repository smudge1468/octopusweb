/* EDIT YOUR ROLES HERE. The website and the server function both read this file.
   open:false shows a role as closed and refuses new applications.
   company must be 'news', 'employment' or 'consulting'. Keep each max at 900 or less. */
(() => {
const why = { id: 'why', label: 'Why do you want this role?', min: 50, max: 900 };
const experience = { id: 'experience', label: 'What relevant experience do you have? Say "none" if you are new.', min: 4, max: 900 };
const q = (id, label) => ({ id, label, min: 50, max: 900 });
const role = (id, company, title, summary, task) => ({ id, company, title, summary, open: true, questions: [why, experience, task] });

globalThis.OG = {
  companies: { news: 'The Financial Times', employment: 'Employment Advice', consulting: 'Business Consulting' },
  availability: ['A few hours a month', '1 to 3 hours a week', '4 to 7 hours a week', '8 or more hours a week'],
  roles: [
    role('journalist', 'news', 'Journalist', 'Find and write Westbridge stories.',
      q('task', 'You hear a rumour about a Westbridge business. What do you do before writing about it?')),
    role('editor', 'news', 'Editor', 'Check articles for accuracy, balance and grammar.',
      q('task', 'An article only gives one side of an argument. How would you handle it?')),
    role('adviser', 'employment', 'Employment Adviser', 'Help people with job searches and CVs.',
      q('task', 'Someone with no experience asks for help with their CV. What would you tell them?')),
    role('coach', 'employment', 'Grammar and Skills Coach', 'Help people improve their writing and other skills.',
      q('task', 'How would you explain the difference between "their", "there" and "they\'re"?')),
    role('consultant', 'consulting', 'Business Consultant', 'Support owners with registration and ongoing advice.',
      q('task', 'A new owner wants to register a business but has no plan. How would you help?')),
    role('recruiter', 'consulting', 'Recruiter', 'Find and screen staff for client businesses.',
      q('task', 'How would you choose between two good applicants for one job?')),
    role('drafter', 'consulting', 'Legal Drafter', 'Draft constitutions and employment contracts.',
      q('task', 'What would you make sure an employment contract includes?')),
  ],
};
})();
