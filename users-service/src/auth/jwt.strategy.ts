import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, ExtractJwt } from 'passport-jwt';
import { AuthService } from './auth.service';
import { JwtPayload } from './jwt-payload.interface';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private authService: AuthService,
    private configService: ConfigService,
  ) {
    super({
      // Détermine comment on extrait le token (header Authorization)
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),

      // Charger la clé publique ES256 depuis un fichier ou via env
      secretOrKey: fs.readFileSync(
        configService.get<string>('PUBLIC_KEY_PATH')!,
        'utf8',
      ),
      // Indique l’algo employé (ES256)
      algorithms: ['ES256'],
    });
  }

  async validate(payload: JwtPayload) {
    console.log("[VALIDATE] validate user: ", payload)
    return this.authService.validateUser(payload);
  }
}
