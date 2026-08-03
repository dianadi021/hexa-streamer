import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../entities/user.entity';
import { ConfigService } from '@nestjs/config';
import { google } from 'googleapis';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async validateUser(email: string, password: string): Promise<User | null> {
    const user = await this.userRepository.findOne({ where: { email } });
    if (user && user.passwordHash && await bcrypt.compare(password, user.passwordHash)) {
      return user;
    }
    return null;
  }

  async login(user: User) {
    const payload = { sub: user.id, email: user.email };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    };
  }

  async register(email: string, password: string, name: string) {
    const existing = await this.userRepository.findOne({ where: { email } });
    if (existing) {
      throw new Error('User already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = this.userRepository.create({
      email,
      passwordHash: hashedPassword,
      name,
    });
    await this.userRepository.save(user);
    return this.login(user);
  }

  async googleLogin(profile: any) {
    const email = profile.emails[0].value;
    let user = await this.userRepository.findOne({ where: { email } });

    if (!user) {
      user = this.userRepository.create({
        email,
        name: profile.displayName,
        googleId: profile.id,
      });
      await this.userRepository.save(user);
    }

    return this.login(user);
  }

  async connectYouTube(userId: string, code: string) {
    const oauth2Client = new google.auth.OAuth2(
      this.configService.get('YOUTUBE_CLIENT_ID'),
      this.configService.get('YOUTUBE_CLIENT_SECRET'),
      this.configService.get('YOUTUBE_REDIRECT_URI'),
    );

    const { tokens } = await oauth2Client.getToken(code);
    
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new Error('User not found');

    user.youtubeAccessToken = tokens.access_token;
    user.youtubeRefreshToken = tokens.refresh_token;
    user.youtubeTokenExpiry = new Date(Date.now() + (tokens.expiry_date || 0));
    
    await this.userRepository.save(user);
    return { success: true };
  }

  async getYouTubeClient(userId: string) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user || !user.youtubeAccessToken) {
      throw new UnauthorizedException('YouTube not connected');
    }

    const oauth2Client = new google.auth.OAuth2(
      this.configService.get('YOUTUBE_CLIENT_ID'),
      this.configService.get('YOUTUBE_CLIENT_SECRET'),
      this.configService.get('YOUTUBE_REDIRECT_URI'),
    );

    oauth2Client.setCredentials({
      access_token: user.youtubeAccessToken,
      refresh_token: user.youtubeRefreshToken,
      expiry_date: user.youtubeTokenExpiry?.getTime(),
    });

    return oauth2Client;
  }
}