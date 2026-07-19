import 'dotenv/config';
import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const customers = [
  { name: 'Didi',                          twitter_handle: '@013Didi' },
  { name: 'GraySmooth',                    twitter_handle: '@Graysuga' },
  { name: 'Sandra Okorie',                 twitter_handle: '@Earnwithsandra8' },
  { name: 'YoruBlackBoy 🖤',              twitter_handle: '@Olanrewaju_mido' },
  { name: 'akoji Christopher',             twitter_handle: '@akojiChristoph1' },
  { name: 'Khalifah',                      twitter_handle: '@khalamy20' },
  { name: 'Alajuba Emmanuel Chukwudi',     twitter_handle: '@MaziChuks14' },
  { name: 'yewande🇳🇬',                  twitter_handle: '@yorubardi' },
  { name: 'E.V.A 🤷🏼‍♀️',               twitter_handle: '@Chetanomso' },
  { name: 'DC',                            twitter_handle: '@Allwell_DC' },
  { name: 'ig_architect',                  twitter_handle: '@paulige18' },
  { name: 'Chimekwele Ruth',               twitter_handle: '@ChimekweleR' },
  { name: 'BeckyBlossoms',                 twitter_handle: '@oshobae_1' },
  { name: 'Beula',                         twitter_handle: '@Deezyn4' },
  { name: 'Lordeyang Messengers',          twitter_handle: '@fortunesecure88' },
  { name: 'RecklessMe',                    twitter_handle: '@bravechief111' },
  { name: 'BiGG BaGG',                     twitter_handle: '@BiGGBaGG01' },
  { name: 'VickieB ☀️',                   twitter_handle: '@Flashy_Vickie' },
  { name: 'Matthew Adeyemi',               twitter_handle: '@Adeyemi065' },
  { name: '🌸Ewawumi🌺🌸',               twitter_handle: '@tkbeauty31' },
  { name: 'Stacy',                         twitter_handle: '@StacyStacylit01' },
];

const tickets: { twitter_handle: string; body: string; tweeted_at: string }[] = [
  {
    twitter_handle: '@013Didi',
    body: 'Piggy, what is happening with withdrawal. Do I have to change pin every single time I want to withdraw? Now, I\'ve been blocked . Seamless is becoming far from you o',
    tweeted_at: '2026-06-26T04:20:00Z',
  },
  {
    twitter_handle: '@Graysuga',
    body: 'Please , I have been trying to withdraw for almost 3hours , OTP has not been sent but your system keeps saying it\'s been sent. Kindly rectify cos I need funds ASAP ..',
    tweeted_at: '2026-06-23T12:00:00Z',
  },
  {
    twitter_handle: '@Earnwithsandra8',
    body: 'you people should unflag my account @piggyvest this is not what they told me before opening a piggyvest account. Release my money to me @piggyvest',
    tweeted_at: '2026-06-26T12:00:00Z',
  },
  {
    twitter_handle: '@Olanrewaju_mido',
    body: 'Hi piggyvest I need to make a withdrawal from my safe lock for medical purposes, please this is between life and death',
    tweeted_at: '2026-06-25T12:00:00Z',
  },
  {
    twitter_handle: '@akojiChristoph1',
    body: '@piggyvest ,what exactly is happening to your withdrawal?',
    tweeted_at: '2026-06-23T12:00:00Z',
  },
  {
    twitter_handle: '@khalamy20',
    body: 'Please respond to my dm, I made a withdrawal and I haven\'t been credited',
    tweeted_at: '2026-06-23T12:00:00Z',
  },
  {
    twitter_handle: '@MaziChuks14',
    body: 'Greetings\n\nI intended locking my Money using safe lock..\n\nI want my interest to be paid upfront but I\'m not seeing the option.. bringing out is maturity..',
    tweeted_at: '2026-06-25T12:00:00Z',
  },
  {
    twitter_handle: '@MaziChuks14',
    body: 'Greetings\n\nI intended locking my Money using safe lock..\n\nI want my interest to be paid upfront but I\'m not seeing the option.. what it\'s bringing out is maturity..\n\nHow can I fit it please?',
    tweeted_at: '2026-06-25T12:00:00Z',
  },
  {
    twitter_handle: '@yorubardi',
    body: 'return the money you stole from my gtbank, thieves! @piggyvest so because i have ny debit card saved on your app for my target savings, you can enter my account to debit mo at anytime that is not in the target savings and even way above how much im supposed to be saving?',
    tweeted_at: '2026-06-05T12:00:00Z',
  },
  {
    twitter_handle: '@Chetanomso',
    body: 'I didn\'t receive the interest credited from last month, and it got wiped out. I\'ve been messaging you, but my DMs are being ignored. @piggyvest, what is going on?',
    tweeted_at: '2026-06-02T12:00:00Z',
  },
  {
    twitter_handle: '@Allwell_DC',
    body: 'Hello I made a withdrawal for over 2 hours I\'m yet to receive it',
    tweeted_at: '2026-06-04T12:00:00Z',
  },
  {
    twitter_handle: '@paulige18',
    body: '@piggyvest\nI sent a sum of money from my wema bank to my piggyvest savings account and the money hasn\'t reflected since yesterday.',
    tweeted_at: '2026-06-04T12:00:00Z',
  },
  {
    twitter_handle: '@ChimekweleR',
    body: 'The phone I used to open my piggyvest account has been assigned to someone else. How do I change to another phone number because the app is requesting for my old number I used to open piggyvest',
    tweeted_at: '2026-06-02T12:00:00Z',
  },
  {
    twitter_handle: '@oshobae_1',
    body: '@piggyvest please refund my money, I didn\'t authorize that debit, you have caused a lot of inconvenience within the last 24hrs, refund my money',
    tweeted_at: '2026-06-06T12:00:00Z',
  },
  {
    twitter_handle: '@Deezyn4',
    body: '@piggyvest I can\'t complete my safe lock process when I get to the final stage that is "preview safe lock" I can\'t click "safe lock"\nPlease assist',
    tweeted_at: '2026-05-23T12:00:00Z',
  },
  {
    twitter_handle: '@fortunesecure88',
    body: 'Good day, I sent money to my piggyvest and u haven\'t received it till now, my kuda said I should contact you guys, that they\'ve sent it already',
    tweeted_at: '2026-05-13T12:00:00Z',
  },
  {
    twitter_handle: '@bravechief111',
    body: '@piggyvest pls am new to the app and don\'t really know way around it, have been trying 2 do my KYC and verify my address but it keep telling me to approve my device which I tried countless times and it\'s not working pls I really need to speak to the support team how can I do so?',
    tweeted_at: '2026-05-01T12:00:00Z',
  },
  {
    twitter_handle: '@BiGGBaGG01',
    body: 'We need a Target savings option whereby is the set target amount isn\'t triggered you don\'t get to access the saved amount… please work on it.',
    tweeted_at: '2026-05-05T12:00:00Z',
  },
  {
    twitter_handle: '@Flashy_Vickie',
    body: 'Hello @piggyvest please is your pocket app down cause I have been trying to fund my piggyvest flex since and it keeps pending while some banks are not even validating it',
    tweeted_at: '2026-05-05T12:00:00Z',
  },
  {
    twitter_handle: '@Adeyemi065',
    body: 'Having Difficulty to change my, number',
    tweeted_at: '2026-05-06T12:00:00Z',
  },
  {
    twitter_handle: '@tkbeauty31',
    body: '@piggyvest you people have withdrawn the money I didn\'t set target for Ds morning I don\'t see it in my piggy app n my GT account has been debited reply to ur DM',
    tweeted_at: '2026-05-21T12:00:00Z',
  },
  {
    twitter_handle: '@StacyStacylit01',
    body: 'Can you please let me have access to your DM? I\'m yet to see the transfer that I did yesterday whereas Access bank has debited me',
    tweeted_at: '2026-05-08T12:00:00Z',
  },
];

async function seed() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    console.log('Seeding customers...');
    const customerIdMap = new Map<string, string>();

    for (const c of customers) {
      const { rows } = await client.query<{ id: string }>(
        `INSERT INTO customers (name, twitter_handle)
         VALUES ($1, $2)
         ON CONFLICT (twitter_handle) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [c.name, c.twitter_handle]
      );
      customerIdMap.set(c.twitter_handle, rows[0].id);
    }

    console.log(`Seeded ${customers.length} customers.`);

    console.log('Seeding tickets...');
    let insertedTickets = 0;
    let skippedTickets = 0;

    for (const t of tickets) {
      const customerId = customerIdMap.get(t.twitter_handle);
      if (!customerId) continue;

      const { rows } = await client.query<{ id: string }>(
        `INSERT INTO tickets (customer_id, body, source, tweeted_at)
         VALUES ($1, $2, 'twitter', $3)
         ON CONFLICT (customer_id, source, tweeted_at, body)
         WHERE source = 'twitter' AND tweeted_at IS NOT NULL
         DO NOTHING
         RETURNING id`,
        [customerId, t.body, t.tweeted_at]
      );

      if (rows.length === 0) {
        skippedTickets += 1;
        continue;
      }

      insertedTickets += 1;

      await client.query(
        `INSERT INTO ticket_events (ticket_id, event_type, payload)
         VALUES ($1, 'ticket_created', $2)`,
        [rows[0].id, JSON.stringify({ source: 'twitter', twitter_handle: t.twitter_handle })]
      );
    }

    console.log(`Seeded ${insertedTickets} tickets (${skippedTickets} already existed).`);

    await client.query('COMMIT');
    console.log('Seed complete.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed — rolled back.', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
