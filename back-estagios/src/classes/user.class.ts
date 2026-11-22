import { Op } from 'sequelize'
import { UserModel } from '../models/User.js'

export class UserClass {
  public static async isExistEmail(email?: string, excludeUserId?: number): Promise<boolean> {
    if (!email) return false

    const user = await UserModel.findOne({
      where: {
        email,
        ...(excludeUserId !== undefined && {
          id: { [Op.ne]: excludeUserId },
        }),
      },
    })

    return user !== null
  }
}
