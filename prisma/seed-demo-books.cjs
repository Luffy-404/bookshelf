const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

const categories = [
  ['Fiction', 'fiction'],
  ['Non-Fiction', 'non-fiction'],
  ['Science', 'science'],
  ['Technology', 'technology'],
  ['Philosophy', 'philosophy'],
  ['History', 'history'],
  ['Biography', 'biography'],
  ['Self-Help', 'self-help'],
]

const books = [
  ['The Midnight Library', 'Matt Haig', 'fiction', 24.99, 19.99, 25, true],
  ['Atomic Habits', 'James Clear', 'self-help', 27.99, 21.99, 40, true],
  ['Sapiens', 'Yuval Noah Harari', 'history', 29.99, 24.99, 18, true],
  ['Clean Code', 'Robert C. Martin', 'technology', 39.99, 34.99, 15, true],
  ['The Pragmatic Programmer', 'Andrew Hunt', 'technology', 42.99, 36.99, 20, true],
  ['Thinking, Fast and Slow', 'Daniel Kahneman', 'non-fiction', 22.99, null, 30, false],
  ['Brief Answers to the Big Questions', 'Stephen Hawking', 'science', 19.99, 15.99, 28, false],
  ['Meditations', 'Marcus Aurelius', 'philosophy', 14.99, 11.99, 35, false],
  ['Steve Jobs', 'Walter Isaacson', 'biography', 31.99, 25.99, 14, false],
  ['The Lean Startup', 'Eric Ries', 'non-fiction', 26.99, 20.99, 22, false],
  ['Dune', 'Frank Herbert', 'fiction', 18.99, 14.99, 32, true],
  ['Project Hail Mary', 'Andy Weir', 'fiction', 23.99, 18.99, 17, true],
  ['The Selfish Gene', 'Richard Dawkins', 'science', 21.99, null, 19, false],
  ['A People’s History', 'Howard Zinn', 'history', 28.99, 23.99, 12, false],
  ['Deep Work', 'Cal Newport', 'self-help', 25.99, 19.99, 26, true],
  ['The Design of Everyday Things', 'Don Norman', 'technology', 33.99, 29.99, 16, false],
  ['The Republic', 'Plato', 'philosophy', 12.99, null, 45, false],
  ['Educated', 'Tara Westover', 'biography', 20.99, 16.99, 24, false],
  ['The Innovators', 'Walter Isaacson', 'technology', 34.99, 28.99, 11, false],
  ['The Book Thief', 'Markus Zusak', 'fiction', 16.99, 12.99, 38, true],
]

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

async function main() {
  const categoryMap = new Map()

  for (const [name, slug] of categories) {
    const category = await prisma.category.upsert({
      where: { slug },
      update: {},
      create: { name, slug, image: `/categories/${slug}.jpg` },
    })

    categoryMap.set(slug, category.id)
  }

  for (const [title, author, categorySlug, price, discountPrice, stock, featured] of books) {
    const slug = slugify(title)
    const imageUrl = `https://picsum.photos/seed/${slug}/400/600`

    await prisma.book.upsert({
      where: { slug },
      update: {
        image: imageUrl,
        imageUrl,
        published: true,
        featured,
      },
      create: {
        title,
        slug,
        author,
        description: `${title} by ${author}. A curated Bookshelf demo title for catalog testing.`,
        categoryId: categoryMap.get(categorySlug),
        price,
        discountPrice,
        stock,
        image: imageUrl,
        imageUrl,
        featured,
        published: true,
      },
    })
  }

  const count = await prisma.book.count()
  console.log(`Seeded ${count} books`)
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
