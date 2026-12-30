/** An invented shop. The answers follow its text word for word, as the real agent has to. */
export const SHEET = {
  title: 'Shop policy',
  name: 'shop-policy.pdf',
  lines: [
    'We are open every day from 10 am to 8 pm.',
    'Delivery inside Dhaka costs 60 taka and takes one or two days.',
    'You can return shoes within 14 days if they are not worn. Bring the receipt.',
    'Gift cards cannot be exchanged for cash.',
  ],
};

export type Story = {
  question: string;
  answer: string;
  /** The line that proves the answer. Null when no line does. */
  line: number | null;
  quote: string;
};

export const STORIES: [Story, ...Story[]] = [
  {
    question: 'Can I return shoes?',
    answer: 'Yes, within 14 days, if they are not worn. Please bring the receipt.',
    line: 2,
    quote: 'You can return shoes within 14 days if they are not worn.',
  },
  {
    question: 'ঢাকায় ডেলিভারি কত?',
    answer: 'ঢাকার ভেতরে ডেলিভারি ৬০ টাকা, আর এক থেকে দুই দিন লাগে।',
    line: 1,
    quote: 'Delivery inside Dhaka costs 60 taka and takes one or two days.',
  },
  {
    question: 'Do you repair bags?',
    answer:
      'I am not sure about this. Leave your email or phone number, and the team will get back to you.',
    line: null,
    quote: '',
  },
];
