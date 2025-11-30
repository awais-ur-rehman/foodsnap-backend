import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { User, type IUser } from '../models/User';
import { type AuthUser } from '../types';
import { logger } from '../utils/logger';

export class AuthService {
  static async createUser(name: string, email: string, password: string): Promise<IUser> {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new Error('Email already exists');
    }

    const passwordHash = await bcrypt.hash(password, env.bcryptSaltRounds);
    const user = new User({ name, email, passwordHash });
    await user.save();

    logger.info(`User created: ${email}`);
    return user;
  }

  static async verifyPassword(email: string, password: string): Promise<IUser> {
    const user = await User.findOne({ email });
    if (!user) {
      throw new Error('Invalid credentials');
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      throw new Error('Invalid credentials');
    }

    return user;
  }

  static createJWT(user: IUser): string {
    const payload: AuthUser = {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
    };

    return jwt.sign(payload, env.jwtSecret, {
      expiresIn: env.jwtExpiresIn,
    } as jwt.SignOptions);
  }

  static verifyJWT(token: string): AuthUser {
    try {
      const decoded = jwt.verify(token, env.jwtSecret) as AuthUser;
      return decoded;
    } catch (error) {
      throw new Error('Invalid or expired token');
    }
  }
}

