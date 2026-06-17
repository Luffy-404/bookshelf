import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const prisma = new PrismaClient()

const categories = [
  { name: 'Fiction', slug: 'fiction', image: '/categories/fiction.jpg' },
  { name: 'Self Help', slug: 'self-help', image: '/categories/self-help.jpg' },
  { name: 'Technology', slug: 'technology', image: '/categories/technology.jpg' },
  { name: 'Business', slug: 'business', image: '/categories/business.jpg' },
  { name: 'Finance', slug: 'finance', image: '/categories/finance.jpg' },
  { name: 'Biography', slug: 'biography', image: '/categories/biography.jpg' },
  { name: 'Science', slug: 'science', image: '/categories/science.jpg' },
  { name: 'History', slug: 'history', image: '/categories/history.jpg' },
]

const cover = (isbn: string) => `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`
const toInr = (usd: number) => Math.max(199, Math.round((usd * 42) / 10) * 10 - 1)

const books = [
  ['1984', '1984', 'George Orwell', 'A chilling dystopian classic about surveillance, propaganda, and the cost of independent thought in a totalitarian state.', 16.99, 13.99, 85, cover('9780451524935'), true, 4.8, 'fiction'],
  ['Animal Farm', 'animal-farm', 'George Orwell', 'A sharp political allegory in which a farm rebellion becomes a timeless warning about power, corruption, and betrayed ideals.', 12.99, 9.99, 90, cover('9780451526342'), true, 4.7, 'fiction'],
  ['The Great Gatsby', 'the-great-gatsby', 'F. Scott Fitzgerald', 'A luminous portrait of wealth, longing, and illusion in Jazz Age America, centered on the mysterious Jay Gatsby.', 14.99, 11.99, 72, cover('9780743273565'), true, 4.5, 'fiction'],
  ['To Kill a Mockingbird', 'to-kill-a-mockingbird', 'Harper Lee', 'A beloved novel of justice, childhood, and moral courage in the American South, told through unforgettable young eyes.', 18.99, 15.99, 68, cover('9780061120084'), true, 4.9, 'fiction'],
  ['The Alchemist', 'the-alchemist', 'Paulo Coelho', 'A modern fable about following dreams, reading omens, and discovering that the greatest treasure may be found within.', 15.99, 12.99, 82, cover('9780062315007'), true, 4.6, 'fiction'],
  ['Harry Potter and the Sorcerer\'s Stone', 'harry-potter-and-the-sorcerers-stone', 'J.K. Rowling', 'The magical beginning of Harry Potter\'s journey at Hogwarts, full of friendship, wonder, and hidden danger.', 19.99, 16.99, 120, cover('9780590353427'), true, 4.9, 'fiction'],
  ['Harry Potter and the Chamber of Secrets', 'harry-potter-and-the-chamber-of-secrets', 'J.K. Rowling', 'Harry returns to Hogwarts and faces a mysterious force attacking students from the shadows of the castle.', 19.99, 16.99, 110, cover('9780439064873'), false, 4.8, 'fiction'],
  ['Harry Potter and the Prisoner of Azkaban', 'harry-potter-and-the-prisoner-of-azkaban', 'J.K. Rowling', 'A darker, richer Hogwarts adventure involving escaped prisoner Sirius Black and secrets from Harry\'s family history.', 20.99, 17.49, 105, cover('9780439136365'), false, 4.9, 'fiction'],
  ['Harry Potter and the Goblet of Fire', 'harry-potter-and-the-goblet-of-fire', 'J.K. Rowling', 'A thrilling tournament draws Harry into international magic, dangerous trials, and the return of a feared enemy.', 22.99, 18.99, 95, cover('9780439139601'), false, 4.8, 'fiction'],
  ['Harry Potter and the Order of the Phoenix', 'harry-potter-and-the-order-of-the-phoenix', 'J.K. Rowling', 'Harry confronts denial, rebellion, and the growing threat of Voldemort in the largest Hogwarts adventure.', 24.99, 20.99, 88, cover('9780439358071'), false, 4.7, 'fiction'],
  ['Harry Potter and the Half-Blood Prince', 'harry-potter-and-the-half-blood-prince', 'J.K. Rowling', 'Secrets from Voldemort\'s past come to light as Harry prepares for a war that is drawing closer.', 23.99, 19.99, 92, cover('9780439785969'), false, 4.8, 'fiction'],
  ['Harry Potter and the Deathly Hallows', 'harry-potter-and-the-deathly-hallows', 'J.K. Rowling', 'Harry, Ron, and Hermione leave Hogwarts to find Horcruxes and bring the epic battle between good and evil to its end.', 24.99, 20.99, 96, cover('9780545010221'), true, 4.9, 'fiction'],
  ['The Hobbit', 'the-hobbit', 'J.R.R. Tolkien', 'Bilbo Baggins joins a company of dwarves on a dragon-haunted quest that changes the fate of Middle-earth.', 17.99, 14.99, 78, cover('9780547928227'), true, 4.8, 'fiction'],
  ['The Fellowship of the Ring', 'the-fellowship-of-the-ring', 'J.R.R. Tolkien', 'The first part of The Lord of the Rings follows Frodo and his companions as a perilous quest begins.', 18.99, 15.99, 74, cover('9780547928210'), true, 4.9, 'fiction'],
  ['The Two Towers', 'the-two-towers', 'J.R.R. Tolkien', 'The fellowship is broken, battles gather, and the fate of the ring moves through shadowed lands.', 18.99, 15.99, 70, cover('9780547928203'), false, 4.8, 'fiction'],
  ['The Return of the King', 'the-return-of-the-king', 'J.R.R. Tolkien', 'The final struggle for Middle-earth reaches its majestic conclusion in courage, sacrifice, and renewal.', 18.99, 15.99, 73, cover('9780547928197'), true, 4.9, 'fiction'],
  ['Atomic Habits', 'atomic-habits', 'James Clear', 'A practical system for building good habits, breaking bad ones, and making tiny improvements that compound over time.', 21.99, 17.99, 130, cover('9780735211292'), true, 4.9, 'self-help'],
  ['Deep Work', 'deep-work', 'Cal Newport', 'A focused guide to cultivating intense concentration and producing meaningful work in a distracted world.', 19.99, 15.99, 86, cover('9781455586691'), true, 4.7, 'self-help'],
  ['The Power of Habit', 'the-power-of-habit', 'Charles Duhigg', 'An engaging look at the science of habits and how routines shape individuals, companies, and societies.', 18.99, 14.99, 79, cover('9780812981605'), true, 4.6, 'self-help'],
  ['Think and Grow Rich', 'think-and-grow-rich', 'Napoleon Hill', 'A classic personal success book exploring desire, persistence, planning, and the mindset of achievement.', 13.99, 10.99, 95, cover('9781585424337'), false, 4.5, 'self-help'],
  ['Can\'t Hurt Me', 'cant-hurt-me', 'David Goggins', 'A raw memoir and mindset manual about resilience, discipline, and pushing beyond self-imposed limits.', 24.99, 19.99, 76, cover('9781544512280'), true, 4.8, 'self-help'],
  ['Ikigai', 'ikigai', 'Hector Garcia and Francesc Miralles', 'A gentle exploration of Japanese longevity, purpose, daily rituals, and the art of living with meaning.', 16.99, 13.49, 84, cover('9780143130727'), false, 4.5, 'self-help'],
  ['The 7 Habits of Highly Effective People', 'the-7-habits-of-highly-effective-people', 'Stephen R. Covey', 'A foundational guide to personal leadership, priorities, trust, and principles that shape effective lives.', 22.99, 18.99, 81, cover('9781982137274'), true, 4.7, 'self-help'],
  ['Mindset', 'mindset', 'Carol S. Dweck', 'A research-backed look at fixed and growth mindsets and how beliefs influence learning, achievement, and resilience.', 17.99, 14.49, 69, cover('9780345472328'), false, 4.6, 'self-help'],
  ['The Subtle Art of Not Giving a F*ck', 'the-subtle-art-of-not-giving-a-fck', 'Mark Manson', 'A blunt, counterintuitive guide to choosing better values and caring deeply about what truly matters.', 18.99, 15.99, 88, cover('9780062457714'), false, 4.4, 'self-help'],
  ['How to Win Friends and Influence People', 'how-to-win-friends-and-influence-people', 'Dale Carnegie', 'A timeless guide to communication, empathy, and building stronger personal and professional relationships.', 14.99, 11.99, 103, cover('9780671027032'), true, 4.7, 'self-help'],
  ['Clean Code', 'clean-code', 'Robert C. Martin', 'A professional guide to writing readable, maintainable software through disciplined practices and clear design habits.', 39.99, 34.99, 54, cover('9780132350884'), true, 4.8, 'technology'],
  ['Refactoring', 'refactoring', 'Martin Fowler', 'A practical catalog of techniques for improving existing code while preserving behavior and reducing design decay.', 44.99, 38.99, 48, cover('9780134757599'), true, 4.7, 'technology'],
  ['Design Patterns', 'design-patterns', 'Erich Gamma, Richard Helm, Ralph Johnson and John Vlissides', 'The influential catalog of reusable object-oriented design patterns for building flexible software systems.', 49.99, 42.99, 42, cover('9780201633610'), true, 4.6, 'technology'],
  ['The Pragmatic Programmer', 'the-pragmatic-programmer', 'David Thomas and Andrew Hunt', 'A seasoned, practical guide to software craftsmanship, career growth, and thinking clearly about code.', 42.99, 36.99, 58, cover('9780135957059'), true, 4.8, 'technology'],
  ['You Don\'t Know JS: Up & Going', 'you-dont-know-js-up-and-going', 'Kyle Simpson', 'A concise introduction to JavaScript\'s foundations and the deeper mechanics behind everyday code.', 28.99, 23.99, 62, cover('9781491924464'), false, 4.6, 'technology'],
  ['Cracking the Coding Interview', 'cracking-the-coding-interview', 'Gayle Laakmann McDowell', 'A comprehensive interview preparation book covering data structures, algorithms, and problem-solving strategies.', 39.99, 32.99, 75, cover('9780984782857'), true, 4.7, 'technology'],
  ['Introduction to Algorithms', 'introduction-to-algorithms', 'Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest and Clifford Stein', 'The standard reference for algorithms, data structures, proofs, and computational problem solving.', 79.99, 67.99, 32, cover('9780262046305'), false, 4.8, 'technology'],
  ['Code Complete', 'code-complete', 'Steve McConnell', 'A detailed handbook of software construction practices, from naming and debugging to architecture-conscious implementation.', 47.99, 39.99, 38, cover('9780735619678'), false, 4.7, 'technology'],
  ['The Mythical Man-Month', 'the-mythical-man-month', 'Frederick P. Brooks Jr.', 'A classic collection of essays on software project management, estimation, complexity, and team communication.', 29.99, 24.99, 44, cover('9780201835953'), false, 4.5, 'technology'],
  ['Artificial Intelligence: A Modern Approach', 'artificial-intelligence-a-modern-approach', 'Stuart Russell and Peter Norvig', 'A definitive textbook covering the major ideas, algorithms, and applications of modern artificial intelligence.', 89.99, 74.99, 25, cover('9780134610993'), true, 4.7, 'technology'],
  ['Zero to One', 'zero-to-one', 'Peter Thiel and Blake Masters', 'A sharp startup book about monopoly, innovation, contrarian thinking, and building valuable companies from scratch.', 22.99, 18.99, 69, cover('9780804139298'), true, 4.6, 'business'],
  ['Good to Great', 'good-to-great', 'Jim Collins', 'A research-driven look at how disciplined companies make the leap from average performance to enduring greatness.', 24.99, 19.99, 64, cover('9780066620992'), true, 4.6, 'business'],
  ['Blue Ocean Strategy', 'blue-ocean-strategy', 'W. Chan Kim and Renee Mauborgne', 'A strategic framework for creating uncontested markets and making competition less central to growth.', 26.99, 21.99, 52, cover('9781625274496'), false, 4.5, 'business'],
  ['The Lean Startup', 'the-lean-startup', 'Eric Ries', 'A modern startup playbook built around validated learning, experimentation, and faster product iteration.', 23.99, 18.99, 71, cover('9780307887894'), true, 4.6, 'business'],
  ['Built to Last', 'built-to-last', 'Jim Collins and Jerry I. Porras', 'An influential study of visionary companies and the principles that help them endure across generations.', 23.99, 19.49, 47, cover('9780060516406'), false, 4.5, 'business'],
  ['Start with Why', 'start-with-why', 'Simon Sinek', 'A leadership book about purpose, inspiration, and why great organizations begin with a clear reason for existing.', 21.99, 17.99, 68, cover('9781591846444'), true, 4.6, 'business'],
  ['The Hard Thing About Hard Things', 'the-hard-thing-about-hard-things', 'Ben Horowitz', 'A candid guide to the difficult decisions, crises, and leadership realities of building a company.', 24.99, 20.49, 57, cover('9780062273208'), false, 4.7, 'business'],
  ['Measure What Matters', 'measure-what-matters', 'John Doerr', 'A practical introduction to OKRs and the goal-setting discipline used by ambitious teams and organizations.', 22.99, 18.49, 55, cover('9780525536222'), false, 4.5, 'business'],
  ['The Innovator\'s Dilemma', 'the-innovators-dilemma', 'Clayton M. Christensen', 'A landmark business book explaining why successful companies can fail when disruptive innovations emerge.', 25.99, 21.99, 43, cover('9780062060242'), true, 4.6, 'business'],
  ['Rework', 'rework', 'Jason Fried and David Heinemeier Hansson', 'A punchy, practical alternative to traditional business advice about productivity, teams, and company building.', 20.99, 16.99, 60, cover('9780307463746'), false, 4.4, 'business'],
  ['Rich Dad Poor Dad', 'rich-dad-poor-dad', 'Robert T. Kiyosaki', 'A personal finance classic contrasting mindsets around money, assets, work, and financial education.', 15.99, 12.99, 99, cover('9781612680194'), true, 4.6, 'finance'],
  ['The Psychology of Money', 'the-psychology-of-money', 'Morgan Housel', 'A thoughtful collection of lessons on wealth, behavior, risk, luck, and long-term financial decision-making.', 19.99, 15.99, 112, cover('9780857197689'), true, 4.8, 'finance'],
  ['The Intelligent Investor', 'the-intelligent-investor', 'Benjamin Graham', 'The enduring value-investing classic about margin of safety, market behavior, and disciplined investing.', 24.99, 19.99, 77, cover('9780060555665'), true, 4.7, 'finance'],
  ['One Up on Wall Street', 'one-up-on-wall-street', 'Peter Lynch', 'An accessible investment guide showing how everyday observations can help identify promising companies.', 18.99, 15.49, 63, cover('9780743200400'), false, 4.6, 'finance'],
  ['A Random Walk Down Wall Street', 'a-random-walk-down-wall-street', 'Burton G. Malkiel', 'A clear, influential guide to markets, indexing, asset allocation, and evidence-based investing.', 22.99, 18.99, 51, cover('9780393358384'), false, 4.5, 'finance'],
  ['The Millionaire Next Door', 'the-millionaire-next-door', 'Thomas J. Stanley and William D. Danko', 'A data-rich look at the habits, discipline, and quiet choices of people who accumulate wealth.', 17.99, 14.99, 58, cover('9781589795471'), false, 4.5, 'finance'],
  ['Your Money or Your Life', 'your-money-or-your-life', 'Vicki Robin and Joe Dominguez', 'A transformative personal finance program connecting money, time, values, and financial independence.', 18.99, 15.49, 49, cover('9780143115762'), false, 4.5, 'finance'],
  ['Common Stocks and Uncommon Profits', 'common-stocks-and-uncommon-profits', 'Philip A. Fisher', 'A classic growth investing book focused on company quality, management, and long-term research.', 20.99, 17.49, 36, cover('9780471445500'), false, 4.5, 'finance'],
  ['The Little Book of Common Sense Investing', 'the-little-book-of-common-sense-investing', 'John C. Bogle', 'A clear case for low-cost index investing from the Vanguard founder, focused on patience and long-term market returns.', 18.99, 15.99, 53, cover('9781119404507'), true, 4.7, 'finance'],
  ['I Will Teach You to Be Rich', 'i-will-teach-you-to-be-rich', 'Ramit Sethi', 'A practical personal finance guide covering automation, saving, investing, spending, and building a richer life.', 19.99, 16.49, 66, cover('9781523505746'), false, 4.6, 'finance'],
  ['Steve Jobs', 'steve-jobs', 'Walter Isaacson', 'A detailed biography of the Apple cofounder, exploring creativity, obsession, product vision, and personal contradictions.', 24.99, 19.99, 72, cover('9781451648539'), true, 4.7, 'biography'],
  ['Elon Musk', 'elon-musk', 'Walter Isaacson', 'A revealing biography of the entrepreneur behind Tesla, SpaceX, and other ventures reshaping technology and industry.', 32.99, 27.99, 61, cover('9781982181284'), true, 4.6, 'biography'],
  ['Long Walk to Freedom', 'long-walk-to-freedom', 'Nelson Mandela', 'Mandela\'s monumental autobiography of resistance, imprisonment, leadership, and the struggle against apartheid.', 21.99, 17.99, 54, cover('9780316548182'), true, 4.8, 'biography'],
  ['Wings of Fire', 'wings-of-fire', 'A.P.J. Abdul Kalam', 'The inspiring autobiography of India\'s missile man, tracing humble beginnings, scientific ambition, and national service.', 14.99, 11.99, 80, cover('9788173711466'), true, 4.7, 'biography'],
  ['Becoming', 'becoming', 'Michelle Obama', 'A warm, reflective memoir about identity, family, public life, and becoming one\'s fullest self.', 24.99, 20.99, 67, cover('9781524763138'), true, 4.8, 'biography'],
  ['Educated', 'educated', 'Tara Westover', 'A powerful memoir about self-invention, family, survival, and the transformative force of education.', 18.99, 15.99, 70, cover('9780399590504'), false, 4.7, 'biography'],
  ['Shoe Dog', 'shoe-dog', 'Phil Knight', 'The candid memoir of Nike\'s founder, filled with risk, persistence, uncertainty, and entrepreneurial grit.', 20.99, 16.99, 59, cover('9781501135910'), true, 4.7, 'biography'],
  ['The Diary of a Young Girl', 'the-diary-of-a-young-girl', 'Anne Frank', 'Anne Frank\'s enduring diary of courage, fear, hope, and humanity while hiding during World War II.', 12.99, 9.99, 83, cover('9780553296983'), false, 4.8, 'biography'],
  ['Cosmos', 'cosmos', 'Carl Sagan', 'A poetic journey through astronomy, science, civilization, and humanity\'s place in the vast universe.', 19.99, 15.99, 64, cover('9780345539434'), true, 4.8, 'science'],
  ['A Brief History of Time', 'a-brief-history-of-time', 'Stephen Hawking', 'A landmark explanation of black holes, cosmology, time, and the big questions of modern physics.', 18.99, 14.99, 73, cover('9780553380163'), true, 4.7, 'science'],
  ['Sapiens', 'sapiens', 'Yuval Noah Harari', 'A sweeping history of humankind, from cognitive revolution to agriculture, empire, capitalism, and modern life.', 24.99, 19.99, 91, cover('9780062316097'), true, 4.8, 'science'],
  ['The Selfish Gene', 'the-selfish-gene', 'Richard Dawkins', 'A foundational evolutionary biology book presenting gene-centered natural selection with clarity and force.', 18.99, 15.49, 46, cover('9780198788607'), false, 4.6, 'science'],
  ['The Gene', 'the-gene', 'Siddhartha Mukherjee', 'A rich history of heredity, genetics, medicine, and the ethical questions surrounding biological inheritance.', 22.99, 18.99, 45, cover('9781476733500'), true, 4.7, 'science'],
  ['The Immortal Life of Henrietta Lacks', 'the-immortal-life-of-henrietta-lacks', 'Rebecca Skloot', 'A compelling story of science, ethics, race, and the woman behind one of medicine\'s most important cell lines.', 17.99, 14.49, 62, cover('9781400052189'), false, 4.7, 'science'],
  ['Silent Spring', 'silent-spring', 'Rachel Carson', 'The environmental classic that exposed pesticide harms and helped launch modern ecological awareness.', 16.99, 13.99, 41, cover('9780618249060'), false, 4.6, 'science'],
  ['Astrophysics for People in a Hurry', 'astrophysics-for-people-in-a-hurry', 'Neil deGrasse Tyson', 'A compact, energetic tour of cosmic ideas, from dark matter to the origins of the universe.', 15.99, 12.99, 74, cover('9780393609394'), false, 4.5, 'science'],
  ['Guns, Germs, and Steel', 'guns-germs-and-steel', 'Jared Diamond', 'A broad historical argument about geography, agriculture, technology, and the uneven development of societies.', 22.99, 18.99, 57, cover('9780393317558'), true, 4.5, 'history'],
  ['The Silk Roads', 'the-silk-roads', 'Peter Frankopan', 'A sweeping retelling of world history centered on the trade routes and empires linking East and West.', 24.99, 20.99, 49, cover('9781101912379'), true, 4.6, 'history'],
  ['A People\'s History of the United States', 'a-peoples-history-of-the-united-states', 'Howard Zinn', 'A provocative history of America told through conflict, labor, civil rights, and marginalized voices.', 21.99, 17.99, 44, cover('9780062397348'), false, 4.5, 'history'],
  ['The Rise and Fall of the Third Reich', 'the-rise-and-fall-of-the-third-reich', 'William L. Shirer', 'A monumental history of Nazi Germany, tracing its origins, machinery of power, war, and collapse.', 29.99, 24.99, 31, cover('9781451651683'), false, 4.7, 'history'],
  ['SPQR', 'spqr', 'Mary Beard', 'A fresh, readable history of ancient Rome, its citizens, politics, myths, and lasting global influence.', 22.99, 18.99, 39, cover('9780871404237'), true, 4.6, 'history'],
  ['The Wright Brothers', 'the-wright-brothers', 'David McCullough', 'A vivid account of the brothers whose persistence, experiments, and courage launched powered flight.', 19.99, 15.99, 48, cover('9781476728759'), false, 4.6, 'history'],
  ['1776', '1776', 'David McCullough', 'A gripping narrative of the American Revolution\'s pivotal year and the leadership tested by uncertainty.', 18.99, 14.99, 42, cover('9780743226721'), false, 4.6, 'history'],
  ['Team of Rivals', 'team-of-rivals', 'Doris Kearns Goodwin', 'A celebrated study of Abraham Lincoln\'s leadership through conflict, cabinet rivalries, and national crisis.', 24.99, 20.99, 37, cover('9780743270755'), true, 4.7, 'history'],
]

async function main() {
  console.log('Seeding Bookshelf catalog...')

  const adminPassword = await hash('admin123', 12)
  const customerPassword = await hash('customer123', 12)

  const admin = await prisma.user.upsert({
    where: { email: 'admin@bookstore.com' },
    update: { role: 'ADMIN' },
    create: {
      email: 'admin@bookstore.com',
      name: 'Admin User',
      password: adminPassword,
      role: 'ADMIN',
    },
  })

  const customer = await prisma.user.upsert({
    where: { email: 'customer@example.com' },
    update: { role: 'CUSTOMER' },
    create: {
      email: 'customer@example.com',
      name: 'Jane Reader',
      password: customerPassword,
      role: 'CUSTOMER',
    },
  })

  await prisma.cartItem.deleteMany()
  await prisma.orderItem.deleteMany()
  await prisma.order.deleteMany()
  await prisma.book.deleteMany()
  await prisma.category.deleteMany()

  const categoryRecords: Record<string, string> = {}
  for (const category of categories) {
    const record = await prisma.category.create({ data: category })
    categoryRecords[category.slug] = record.id
  }

  for (const [
    title,
    slug,
    author,
    description,
    price,
    discountPrice,
    stock,
    image,
    featured,
    rating,
    categorySlug,
  ] of books) {
    await prisma.book.create({
      data: {
        title: String(title),
        slug: String(slug),
        author: String(author),
        description: String(description),
        price: toInr(Number(price)),
        discountPrice: discountPrice === null ? null : toInr(Number(discountPrice)),
        stock: Number(stock),
        image: String(image),
        imageUrl: String(image),
        featured: Boolean(featured),
        published: true,
        rating: Number(rating),
        categoryId: categoryRecords[String(categorySlug)],
      },
    })
  }

  console.log(`Seeded users: ${admin.email}, ${customer.email}`)
  console.log(`Seeded ${categories.length} categories and ${books.length} books.`)
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
