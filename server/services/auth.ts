import { TRPCError } from '@trpc/server'
import { db } from '../db'
import { users } from '../db/schema'
import { eq } from 'drizzle-orm'
import bcrypt from 'bcryptjs'
import { error } from 'node:console'

export async function registerUser(username:string,password:string) {
  const exist = await db.query.users.findFirst({
    where:eq(users.username,username)
  })
  if (exist) { throw new Error("用户已存在") }

  const hashedPassword = await bcrypt.hash(password, 10) //密码加密，无需在意

  const newUser = await db.insert(users).values({
    username: username,
    password: hashedPassword
  }).returning().get()

  return {
    success: true,
    message: '注册成功',
    user: {
      id: newUser.id,
      username: newUser.username
    }
  }
}

export async function loginUser(username:string,password:string) {
  const user = await db.query.users.findFirst({
    where:eq(users.username,username)
  })
  if (!user) { throw new Error('用户不存在') }

  // 验证密码
  const isValidPassword = await bcrypt.compare(password, user.password)
  if (!isValidPassword) { throw new Error('密码错误') }
  // 箭头函数返回值，类型由推断得出
  return {
    success: true,
    message: '登录成功',
    user: {
      id: user.id,
      username: user.username
    }
  }
}

export async function getAllUsers() {
  return await db.query.users.findMany()
}

export async function getUserByName(username:string) {
  const userFound = await db.query.users.findFirst({
    where:eq(users.username,username)
  });
  if (!userFound) {
    return {
      id: -1,
      username: 'Not Found',
      password: '',
      createdAt: new Date()
    }
  }
  return userFound;
}

export async function changeUserInfo(username: string, password: string, newUsername: string, newPassword: string) {
  const loginRes = await loginUser(username, password);
  if (!loginRes.success) {
    throw new Error("用户名或密码错误");
  }
  const newNameUser = await db.query.users.findFirst({
    where: eq(users.username, newUsername)
  });
  if (newNameUser) {
    throw new Error("该用户名对应的用户已存在");
  }
  await db.update(users).set({
    username: newUsername,
    password: await bcrypt.hash(newPassword, 10)
  }).where(eq(users.username, username)).run();
  const mutatedUser = await db.query.users.findFirst({
    where: eq(users.username, newUsername)
  });
  if (!mutatedUser || mutatedUser.username !== newUsername || !await bcrypt.compare(newPassword, mutatedUser.password)) {
    throw new Error("未知原因，用户信息未更新");
  }
  return {
    success: true,
    message: '修改成功',
    user: {
      id: mutatedUser.id,
      username: mutatedUser.username
    }
  };
}