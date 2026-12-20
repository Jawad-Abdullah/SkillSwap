// Add repeatable demo accounts, skills, swap requests, and reviews.
const bcrypt = require('bcrypt');
const db = require('./database');
const APP_BRANDING = require('../config/appConfig');

// Every demo account uses 123456; change these before using real accounts.
const demoUsers = [
  { name: 'Avery Brooks', email: 'demo1@test.com', password: '123456', bio: 'Designer who enjoys learning music.' },
  { name: 'Jordan Lee', email: 'demo2@test.com', password: '123456', bio: 'Web developer and language learner.' },
  { name: 'Liam Patel', email: 'demo3@test.com', password: '123456', bio: 'Math tutor who likes solving puzzles.' },
  { name: 'Mia Chen', email: 'demo4@test.com', password: '123456', bio: 'Fitness coach and Spanish speaker.' },
  { name: 'Noah Ahmed', email: 'demo5@test.com', password: '123456', bio: 'Programmer who plays guitar.' },
  { name: 'Sofia Garcia', email: 'demo6@test.com', password: '123456', bio: 'Language teacher and illustrator.' },
  { name: 'Ethan Wilson', email: 'demo7@test.com', password: '123456', bio: 'Musician who enjoys mathematics.' },
  { name: 'Zara Khan', email: 'demo8@test.com', password: '123456', bio: 'Yoga instructor and aspiring coder.' }
];

const demoSkills = [
  { email: 'demo1@test.com', title: 'Logo and brand design', description: 'Learn the basics of making a clear visual identity.', category: 'Design', type: 'offer' },
  { email: 'demo1@test.com', title: 'Watercolor illustration', description: 'Practice simple watercolor techniques together.', category: 'Design', type: 'offer' },
  { email: 'demo1@test.com', title: 'Guitar basics', description: 'Looking for help learning beginner guitar chords.', category: 'Music', type: 'want' },
  { email: 'demo2@test.com', title: 'JavaScript fundamentals', description: 'Friendly introduction to variables, functions, and the web.', category: 'Programming', type: 'offer' },
  { email: 'demo2@test.com', title: 'Build a simple website', description: 'Learn how to put together a small responsive website.', category: 'Programming', type: 'offer' },
  { email: 'demo2@test.com', title: 'Spanish conversation', description: 'Looking for a partner to practice everyday Spanish.', category: 'Languages', type: 'want' },
  { email: 'demo3@test.com', title: 'Algebra tutoring', description: 'Practice algebra problems step by step.', category: 'Maths', type: 'offer' },
  { email: 'demo3@test.com', title: 'Geometry basics', description: 'Review shapes, angles, and proofs at your own pace.', category: 'Maths', type: 'offer' },
  { email: 'demo3@test.com', title: 'Piano lessons', description: 'Looking for a patient beginner piano teacher.', category: 'Music', type: 'want' },
  { email: 'demo4@test.com', title: 'Spanish conversation practice', description: 'Practice speaking Spanish in a relaxed setting.', category: 'Languages', type: 'offer' },
  { email: 'demo4@test.com', title: 'Beginner yoga', description: 'A gentle introduction to yoga poses and breathing.', category: 'Fitness', type: 'offer' },
  { email: 'demo4@test.com', title: 'Digital drawing', description: 'Looking to learn basic digital illustration.', category: 'Design', type: 'want' },
  { email: 'demo5@test.com', title: 'Python for beginners', description: 'Get started with Python through small exercises.', category: 'Programming', type: 'offer' },
  { email: 'demo5@test.com', title: 'Guitar practice', description: 'Learn chords and strumming patterns for beginners.', category: 'Music', type: 'offer' },
  { email: 'demo5@test.com', title: 'French basics', description: 'Looking for help with beginner French conversation.', category: 'Languages', type: 'want' },
  { email: 'demo6@test.com', title: 'English conversation', description: 'Practice natural everyday English conversation.', category: 'Languages', type: 'offer' },
  { email: 'demo6@test.com', title: 'Poster design', description: 'Learn layout, color, and typography for posters.', category: 'Design', type: 'offer' },
  { email: 'demo7@test.com', title: 'Beginner guitar lessons', description: 'Learn to tune a guitar and play a few songs.', category: 'Music', type: 'offer' },
  { email: 'demo7@test.com', title: 'Fractions and percentages', description: 'Make fractions and percentages easier to understand.', category: 'Maths', type: 'offer' },
  { email: 'demo8@test.com', title: 'Yoga and stretching', description: 'Build a simple stretching and yoga routine.', category: 'Fitness', type: 'offer' }
];

const demoRequests = [
  { sender: 'demo1@test.com', receiver: 'demo2@test.com', skill: 'JavaScript fundamentals', message: 'Could you teach me the basics? I can help with logo design.', status: 'completed' },
  { sender: 'demo3@test.com', receiver: 'demo1@test.com', skill: 'Logo and brand design', message: 'Would you trade a design session for algebra tutoring?', status: 'accepted' },
  { sender: 'demo2@test.com', receiver: 'demo4@test.com', skill: 'Spanish conversation practice', message: 'I would love to practice Spanish and can help with coding.', status: 'pending' },
  { sender: 'demo6@test.com', receiver: 'demo7@test.com', skill: 'Beginner guitar lessons', message: 'Can we swap English conversation for a guitar lesson?', status: 'completed' },
  { sender: 'demo8@test.com', receiver: 'demo3@test.com', skill: 'Algebra tutoring', message: 'Could you help me with algebra in exchange for yoga?', status: 'rejected' }
];

const demoReviews = [
  { message: 'Could you teach me the basics? I can help with logo design.', reviewer: 'demo1@test.com', rating: 5, comment: 'Clear explanations and a fun skill exchange.' },
  { message: 'Can we swap English conversation for a guitar lesson?', reviewer: 'demo7@test.com', rating: 4, comment: 'A friendly and useful language practice session.' }
];

async function seed() {
  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (name, email, password, bio)
    VALUES (@name, @email, @password, @bio)
  `);

  for (const user of demoUsers) {
    insertUser.run({
      ...user,
      password: await bcrypt.hash(user.password, 10)
    });
  }

  const insertSkill = db.prepare(`
    INSERT INTO skills (user_id, title, description, category, type)
    SELECT users.id, @title, @description, @category, @type
    FROM users
    WHERE users.email = @email
      AND NOT EXISTS (
        SELECT 1 FROM skills
        WHERE skills.user_id = users.id AND skills.title = @title
      )
  `);

  const insertRequest = db.prepare(`
    INSERT INTO swap_requests (sender_id, receiver_id, skill_id, message, status)
    SELECT sender.id, receiver.id, skills.id, @message, @status
    FROM users AS sender
    JOIN users AS receiver ON receiver.email = @receiver
    JOIN skills ON skills.user_id = receiver.id AND skills.title = @skill
    WHERE sender.email = @sender
      AND NOT EXISTS (
        SELECT 1 FROM swap_requests
        WHERE swap_requests.sender_id = sender.id
          AND swap_requests.receiver_id = receiver.id
          AND swap_requests.message = @message
      )
  `);

  const insertReview = db.prepare(`
    INSERT INTO reviews (request_id, reviewer_id, rating, comment)
    SELECT swap_requests.id, users.id, @rating, @comment
    FROM swap_requests
    JOIN users ON users.email = @reviewer
    WHERE swap_requests.message = @message
      AND NOT EXISTS (
        SELECT 1 FROM reviews
        WHERE reviews.request_id = swap_requests.id
          AND reviews.reviewer_id = users.id
      )
  `);

  const insertSeedData = db.transaction(() => {
    for (const skill of demoSkills) {
      insertSkill.run(skill);
    }

    for (const request of demoRequests) {
      insertRequest.run(request);
    }

    for (const review of demoReviews) {
      insertReview.run(review);
    }
  });

  insertSeedData();
  console.log(`Seeded ${demoUsers.length} ${APP_BRANDING.appName} demo users, ${demoSkills.length} skills, ${demoRequests.length} swap requests, and ${demoReviews.length} reviews.`);
  console.log('Demo login: demo1@test.com or demo2@test.com / 123456');
  db.close();
}

seed().catch((error) => {
  console.error(`Could not seed the ${APP_BRANDING.appName} database:`, error);
  db.close();
  process.exitCode = 1;
});
