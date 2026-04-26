import { FLOWERS } from '../src/data/flowers'
import { MISC_PRODUCTS } from '../src/data/misc-products'
import { SEEDED_USERS } from '../src/data/users'
import { prisma } from '../src/core/db'

const main = async () => {
  for (const user of SEEDED_USERS) {
    await prisma.user.upsert({
      where: { id: user.id },
      update: {
        username: user.username,
        password: user.password,
        role: user.role,
        displayName: user.displayName,
      },
      create: user,
    })
  }

  for (const [index, flower] of FLOWERS.entries()) {
    await prisma.flower.upsert({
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
    })
  }

  for (const [index, product] of MISC_PRODUCTS.entries()) {
    await prisma.miscProduct.upsert({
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
    })
  }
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
