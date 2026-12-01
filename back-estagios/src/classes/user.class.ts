import { Op } from 'sequelize'
import { UserModel } from '../models/User.js'
import { usuarioIdSchema } from '../schemas/usuario.schema.js'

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
  public static isValidId(rawId: string | undefined | null): number | null {
    const result = usuarioIdSchema.safeParse(rawId)
    return result.success ? result.data : null
  }
}
