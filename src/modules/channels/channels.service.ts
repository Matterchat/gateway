import { db, User } from '@matterchat/database';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ChannelsService {
  async checkAccess(user: User, channelId: string): Promise<boolean> {
    if (!channelId) return false;

    const channel = await db.channel.findUnique({
      where: { id: channelId },
      select: {
        workspaceId: true,
      },
    });
    if (!channel) return false;

    const membership = await db.workspaceMemberships.findFirst({
      where: {
        userId: user.id,
        workspaceId: channel.workspaceId,
      },
    });

    return !!membership;
  }
}
