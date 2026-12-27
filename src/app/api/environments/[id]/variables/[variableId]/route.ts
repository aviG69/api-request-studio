import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { z } from 'zod'

const updateVariableSchema = z.object({
  key: z.string().min(1).max(100).optional(),
  value: z.string().max(5000).optional(),
  type: z.enum(['DEFAULT', 'SECRET']).optional(),
  description: z.string().max(500).optional().nullable(),
})

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string; variableId: string }> }
) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id, variableId } = await params

  const environment = await prisma.environment.findUnique({
    where: { id },
    include: { workspace: { include: { members: true } } },
  })

  if (!environment) {
    return NextResponse.json({ error: 'Environment not found' }, { status: 404 })
  }

  const membership = environment.workspace.members.find((m) => m.userId === session.user!.id)
  if (!membership || membership.role === 'VIEWER') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const body = await req.json()
    const data = updateVariableSchema.parse(body)

    const updated = await prisma.environmentVariable.update({
      where: { id: variableId },
      data,
    })

    return NextResponse.json(updated)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.flatten() }, { status: 400 })
    }
    return NextResponse.json({ error: 'Failed to update variable' }, { status: 500 })
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string; variableId: string }> }
) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id, variableId } = await params

  const environment = await prisma.environment.findUnique({
    where: { id },
    include: { workspace: { include: { members: true } } },
  })

  if (!environment) {
    return NextResponse.json({ error: 'Environment not found' }, { status: 404 })
  }

  const membership = environment.workspace.members.find((m) => m.userId === session.user!.id)
  if (!membership || membership.role === 'VIEWER') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  await prisma.environmentVariable.delete({ where: { id: variableId } })

  return NextResponse.json({ success: true })
}
