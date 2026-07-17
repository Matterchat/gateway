import { db } from '@matterchat/database';
import { Injectable } from '@nestjs/common';

@Injectable()
export class UsersService {
  public async getUserById(userId: string) {
    const user = await db.user.findUnique({
      where: { id: userId },
    });
    if (!user) throw new Error('User not found');

    return user;
  }
}
