import { type NextFunction, type Request, type Response } from 'express';
import { AuthService } from '../services/auth.service';
import { AppError } from '../utils/errors';

export class AuthController {
  static async signup(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name, email, password } = req.body;

      const user = await AuthService.createUser(name, email, password);
      const token = AuthService.createJWT(user);

      res.status(200).json({
        token,
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          createdAt: user.createdAt.toISOString(),
        },
      });
    } catch (error) {
      if (error instanceof Error && error.message === 'Email already exists') {
        next(new AppError('Email already exists', 409));
      } else {
        next(error);
      }
    }
  }

  static async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password } = req.body;

      const user = await AuthService.verifyPassword(email, password);
      const token = AuthService.createJWT(user);

      res.status(200).json({
        token,
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
        },
      });
    } catch (error) {
      if (error instanceof Error && error.message === 'Invalid credentials') {
        next(new AppError('Invalid credentials', 401));
      } else {
        next(error);
      }
    }
  }
}

