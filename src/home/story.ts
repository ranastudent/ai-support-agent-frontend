/** Part of a document of the invented demo shop. */
export const SHEET = {
  title: 'Delivery and returns at Meghla Tea House',
  name: 'delivery-and-returns.txt',
  lines: [
    'Inside Dhaka city, delivery costs 60 taka and takes one to two working days.',
    'Outside Dhaka, delivery costs 130 taka and takes three to five working days.',
    'Unused cups, teapots and tea sets can be returned within 14 days after delivery, in the original box.',
    'If something arrives broken, send a photo within 48 hours after delivery.',
  ],
};

export type Story = {
  question: string;
  answer: string;
  /** The line that proves the answer. Null when no line does. */
  line: number | null;
  /** The start of that line. */
  quote: string;
};

/** Replies of the live agent from the evaluation, saved word for word. */
export const SAVED_ON = '30 December 2026';
export const STORIES: [Story, ...Story[]] = [
  {
    question: 'How much is delivery to Khulna, and how long does it take?',
    answer: 'Delivery outside Dhaka costs 130 taka and takes three to five working days.',
    line: 1,
    quote: 'Outside Dhaka, delivery costs 130 taka and takes three to five working days.',
  },
  {
    question: 'ঢাকার ভেতরে ডেলিভারি চার্জ কত?',
    answer: 'ঢাকার ভেতরে ডেলিভারি চার্জ ৬০ টাকা।',
    line: 0,
    quote: 'Inside Dhaka city, delivery costs 60 taka',
  },
  {
    question: 'Can I send back a tea set that I have not used?',
    answer:
      'Yes, unused tea sets can be returned within 14 days after delivery, as long as they are in their original box.',
    line: 2,
    quote:
      'Unused cups, teapots and tea sets can be returned within 14 days after delivery, in the original box.',
  },
  {
    question: 'Do you sell coffee beans?',
    answer:
      'I am not sure about this. Leave your email or phone number below, and the team will get back to you.',
    line: null,
    quote: '',
  },
];
