type Section = { id: string; title: string; text: string[]; list?: string[] };
export type Policy = { title: string; intro: string; updated: string; sections: Section[] };
export type PolicyLanguage = 'en' | 'bn';

export const CONTACT = 'https://github.com/ranastudent/ai-support-agent-frontend/issues';

/** Both languages say the same. Change them together, and only with what the code really does. */
export const POLICY: Record<PolicyLanguage, Policy> = {
  en: {
    title: 'Privacy policy',
    intro:
      'AI Support Agent is a learning project by one developer. It answers customers of small shops in a chat. This page says what it stores, who else sees it, and how you delete it.',
    updated: 'In force since 31 December 2026.',
    sections: [
      {
        id: 'customers',
        title: 'When you write in the chat of a shop',
        text: ['The shop decides what happens with your data. We store it for the shop:'],
        list: [
          'your messages, and your rating of the chat',
          'voice messages and pictures, for 30 days. What was said or shown stays as text',
          'the email or phone number that you leave for the team',
          'the name, phone number and address of an order',
          'on Telegram and Messenger, the number that the service gives you there',
        ],
      },
      {
        id: 'owners',
        title: 'When you have an account',
        text: ['We store what the app needs to work:'],
        list: [
          'your email address, and your password in a form that cannot be read back',
          'with Google login, the number of your Google account. We never see your Google password',
          'your documents as text, your products, orders and settings',
          'the name, email address and role of each member of your team. The owner sees them, and can remove a member at any time',
          'the keys of your Telegram bot or Facebook Page, encrypted',
          'the address of your browser at its notification service, when you turn notifications on',
        ],
      },
      {
        id: 'others',
        title: 'Who else handles the data',
        text: [
          'We sell nothing, show no advertising, and use no cookies that follow you. These services do a part of the work:',
        ],
        list: [
          'Google (Gemini) reads messages, voice, pictures and documents to answer. We use the free plan, so Google may use them to improve its products, and people there may read them. Do not send anything private',
          'Neon stores the database, in Singapore',
          'Render runs the server and this website',
          'Telegram or Meta deliver the messages when you write to a shop there',
          'the notification service of your browser delivers notifications, encrypted',
        ],
      },
      {
        id: 'device',
        title: 'On your device',
        text: [
          'The chat remembers for one day which conversation is yours. The dashboard uses one cookie, only to keep you logged in. The internet address of a visitor is used to stop attacks. It is not stored in the database, and a log holds at most a scrambled form of it.',
        ],
      },
      {
        id: 'time',
        title: 'How long we keep it',
        text: [
          'Everything else stays until you or the shop delete it. After that, a copy for emergencies can exist for up to 30 days, and nobody uses it for anything else.',
        ],
      },
      {
        id: 'delete',
        title: 'How to delete your data',
        text: ['You need nobody for this:'],
        list: [
          'A customer opens the chat and presses "Delete this chat" at the bottom. Messages, pictures and requests are gone at once. An order stays with the shop, because the shop has to deliver it',
          'On Telegram and Messenger, or for an order, ask the shop. It deletes the conversation in its dashboard',
          'An owner opens "Your data" in the dashboard, downloads a copy, and deletes the business with everything in it',
          'If none of this works, open an issue on GitHub. Issues are public, so write no private data there',
        ],
      },
    ],
  },
  bn: {
    title: 'গোপনীয়তা নীতি',
    intro:
      'AI Support Agent একজন ডেভেলপারের শেখার প্রজেক্ট। এটা ছোট দোকানের কাস্টমারদের চ্যাটে উত্তর দেয়। এখানে লেখা আছে কী জমা রাখা হয়, আর কে দেখে, এবং কীভাবে মুছবেন।',
    updated: '৩১ ডিসেম্বর ২০২৬ থেকে কার্যকর।',
    sections: [
      {
        id: 'customers',
        title: 'যখন আপনি কোনো দোকানের চ্যাটে লেখেন',
        text: ['আপনার তথ্য নিয়ে সিদ্ধান্ত নেয় দোকান। দোকানের হয়ে আমরা জমা রাখি:'],
        list: [
          'আপনার মেসেজ, আর চ্যাটের রেটিং',
          'ভয়েস মেসেজ ও ছবি, ৩০ দিন। কী বলা বা দেখানো হয়েছিল, তা লেখা হিসেবে থাকে',
          'দোকানের টিমের জন্য আপনি যে ইমেইল বা ফোন নম্বর দেন',
          'অর্ডারের নাম, ফোন নম্বর ও ঠিকানা',
          'টেলিগ্রাম ও মেসেঞ্জারে, সেই সার্ভিস আপনাকে যে নম্বর দেয়',
        ],
      },
      {
        id: 'owners',
        title: 'যখন আপনার অ্যাকাউন্ট আছে',
        text: ['অ্যাপ চালাতে যা লাগে, আমরা তা জমা রাখি:'],
        list: [
          'আপনার ইমেইল, আর পাসওয়ার্ড এমনভাবে যা ফেরত পড়া যায় না',
          'গুগল দিয়ে লগইন করলে আপনার গুগল অ্যাকাউন্টের নম্বর। গুগলের পাসওয়ার্ড আমরা কখনো দেখি না',
          'টিমের প্রতিটি সদস্যের নাম, ইমেইল ঠিকানা আর ভূমিকা। মালিক এগুলো দেখেন, আর যেকোনো সময় সদস্যকে বাদ দিতে পারেন',
          'আপনার ডকুমেন্টের লেখা, পণ্য, অর্ডার ও সেটিংস',
          'আপনার টেলিগ্রাম বট বা ফেসবুক পেজের চাবি, এনক্রিপ্ট করে',
          'নোটিফিকেশন চালু করলে, নোটিফিকেশন সার্ভিসে আপনার ব্রাউজারের ঠিকানা',
        ],
      },
      {
        id: 'others',
        title: 'আর কারা এই তথ্য নিয়ে কাজ করে',
        text: [
          'আমরা কিছু বিক্রি করি না, বিজ্ঞাপন দেখাই না, আর আপনাকে অনুসরণ করে এমন কুকি রাখি না। এই সার্ভিসগুলো কাজের একটা অংশ করে:',
        ],
        list: [
          'উত্তর দিতে গুগল (Gemini) মেসেজ, ভয়েস, ছবি ও ডকুমেন্ট পড়ে। আমরা ফ্রি প্ল্যান ব্যবহার করি, তাই গুগল এগুলো তাদের পণ্য উন্নত করতে ব্যবহার করতে পারে, এবং সেখানকার মানুষও পড়তে পারে। ব্যক্তিগত কিছু পাঠাবেন না',
          'Neon ডেটাবেস রাখে, সিঙ্গাপুরে',
          'Render সার্ভার ও এই ওয়েবসাইট চালায়',
          'টেলিগ্রাম বা মেসেঞ্জারে লিখলে টেলিগ্রাম বা মেটা মেসেজ পৌঁছে দেয়',
          'আপনার ব্রাউজারের নোটিফিকেশন সার্ভিস এনক্রিপ্ট করা নোটিফিকেশন পৌঁছে দেয়',
        ],
      },
      {
        id: 'device',
        title: 'আপনার ফোন বা কম্পিউটারে',
        text: [
          'কোন চ্যাটটা আপনার, তা চ্যাট এক দিন মনে রাখে। ড্যাশবোর্ড একটাই কুকি রাখে, শুধু আপনাকে লগইন রাখতে। আক্রমণ ঠেকাতে ভিজিটরের ইন্টারনেট ঠিকানা ব্যবহার হয়। সেটা ডেটাবেসে রাখা হয় না, লগে বড়জোর তার এলোমেলো করা রূপ থাকে।',
        ],
      },
      {
        id: 'time',
        title: 'কত দিন রাখা হয়',
        text: [
          'বাকি সব থাকে যতক্ষণ না আপনি বা দোকান মুছে দেন। মোছার পরেও বিপদের সময়ের জন্য রাখা একটা কপি ৩০ দিন পর্যন্ত থাকতে পারে। সেটা অন্য কোনো কাজে ব্যবহার হয় না।',
        ],
      },
      {
        id: 'delete',
        title: 'কীভাবে আপনার তথ্য মুছবেন',
        text: ['এর জন্য কাউকে বলতে হয় না:'],
        list: [
          'কাস্টমার চ্যাট খুলে নিচে "Delete this chat" চাপবেন। মেসেজ, ছবি ও অনুরোধ সাথে সাথে মুছে যায়। অর্ডার দোকানের কাছে থাকে, কারণ দোকানকে সেটা পৌঁছাতে হয়',
          'টেলিগ্রাম ও মেসেঞ্জারের চ্যাট বা অর্ডারের জন্য দোকানকে বলুন। দোকান তার ড্যাশবোর্ড থেকে চ্যাট মুছে দেবে',
          'দোকানের মালিক ড্যাশবোর্ডে "Your data" খুলে একটা কপি নামাবেন, তারপর সবকিছু সহ ব্যবসা মুছবেন',
          'কোনোটাই কাজ না করলে GitHub-এ একটা issue খুলুন। Issue সবাই দেখতে পায়, তাই সেখানে ব্যক্তিগত কিছু লিখবেন না',
        ],
      },
    ],
  },
};
