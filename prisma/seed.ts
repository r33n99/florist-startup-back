import { FLOWERS } from '../src/data/flowers'
import { MISC_PRODUCTS } from '../src/data/misc-products'
import { SEEDED_USERS } from '../src/data/users'
import { prisma } from '../src/core/db'

const main = async () => {
  await Promise.all(
    SEEDED_USERS.map((user) =>
      prisma.user.upsert({
        where: { id: user.id },
        update: {
          username: user.username,
          password: user.password,
          role: user.role,
          displayName: user.displayName,
        },
        create: user,
      }),
    ),
  )

  await Promise.all(
    FLOWERS.map((flower, index) =>
      prisma.flower.upsert({
        where: { id: flower.id },
        update: {
          name: flower.name,
          unitCost: flower.unitCost,
          active: true,
          sortOrder: index,
        },
        create: {
          ...flower,
          active: true,
          sortOrder: index,
        },
      }),
    ),
  )

  await Promise.all(
    MISC_PRODUCTS.map((product, index) =>
      prisma.miscProduct.upsert({
        where: { id: product.id },
        update: {
          name: product.name,
          unitCost: product.unitCost,
          category: product.category,
          active: true,
          sortOrder: index,
        },
        create: {
          ...product,
          active: true,
          sortOrder: index,
        },
      }),
    ),
  )
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (error) => {
    console.error(error)
    await prisma.$disconnect()
    process.exit(1)
  })
