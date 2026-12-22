import { Controller, Post, Body, Get, HttpCode, HttpStatus, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { VerificationService } from './verification/verification.service';
import {
  RegisterDto,
  RegisterRiderDto,
  RegisterRestaurantOwnerDto,
  LoginDto,
  RefreshTokenDto,
  SendEmailVerificationDto,
  VerifyEmailDto,
  SendPhoneVerificationDto,
  VerifyPhoneDto,
  ForgotPasswordDto,
  ResetPasswordDto,
} from './dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { Public } from './guards/public.decorator';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly verificationService: VerificationService
  ) {}

  @Public()
  @Post('register')
  @ApiOperation({ summary: 'Register a new user account' })
  @ApiResponse({ status: 201, description: 'User registered successfully' })
  @ApiResponse({ status: 409, description: 'Email or phone already in use' })
  async register(@Body() dto: RegisterDto, @Req() req: any) {
    return this.authService.register(dto);
  }

  @Public()
  @Post('register-rider')
  @ApiOperation({ summary: 'Register a rider account pending admin verification' })
  async registerRider(@Body() dto: RegisterRiderDto) {
    return this.authService.registerRider(dto);
  }

  @Public()
  @Post('register-owner')
  @ApiOperation({ summary: 'Register a restaurant owner account' })
  async registerOwner(@Body() dto: RegisterRestaurantOwnerDto) {
    return this.authService.registerRestaurantOwner(dto);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login user and get access/refresh tokens' })
  @ApiResponse({ status: 200, description: 'Login successful' })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token using refresh token' })
  @ApiResponse({ status: 200, description: 'Token refreshed' })
  @ApiResponse({ status: 401, description: 'Invalid or expired refresh token' })
  async refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto.refreshToken);
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Logout user and invalidate session' })
  @ApiResponse({ status: 200, description: 'Logged out successfully' })
  async logout(@Body() dto: RefreshTokenDto, @Req() req: any) {
    const userId = req.user?.id;
    return this.authService.logout(dto.refreshToken, userId);
  }

  @Public()
  @Post('send-email-verification')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Send email verification code',
    description:
      'Sends a verification code to the provided email address. Does not reveal whether the email exists.',
  })
  @ApiResponse({
    status: 200,
    description: 'If an account exists for this email, a verification code has been sent.',
  })
  async sendEmailVerification(@Body() dto: SendEmailVerificationDto) {
    return this.verificationService.sendEmailVerification(dto.email);
  }

  @Public()
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify email with code',
    description:
      'Verifies the email address using the provided code. Returns generic messages to prevent account enumeration.',
  })
  @ApiResponse({ status: 200, description: 'Email verified successfully.' })
  @ApiResponse({ status: 401, description: 'Invalid verification code' })
  async verifyEmail(@Body() dto: VerifyEmailDto) {
    return this.verificationService.verifyEmail(dto.email, dto.code);
  }

  @Public()
  @Post('send-phone-verification')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Send phone verification code',
    description:
      'Sends a verification code to the provided phone number. Does not reveal whether the phone exists.',
  })
  @ApiResponse({
    status: 200,
    description: 'If an account exists for this phone, a verification code has been sent.',
  })
  @ApiResponse({ status: 400, description: 'Maximum resend attempts reached.' })
  async sendPhoneVerification(@Body() dto: SendPhoneVerificationDto) {
    return this.verificationService.sendPhoneVerification(dto.phone);
  }

  @Public()
  @Post('verify-phone')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify phone with code',
    description:
      'Verifies the phone number using the provided code. Returns generic messages to prevent account enumeration.',
  })
  @ApiResponse({ status: 200, description: 'Phone verified successfully.' })
  @ApiResponse({ status: 401, description: 'Invalid verification code' })
  async verifyPhone(@Body() dto: VerifyPhoneDto) {
    return this.verificationService.verifyPhone(dto.phone, dto.code);
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Request password reset link',
    description:
      'Sends a password reset link to the provided email. Does not reveal whether the email exists in the system.',
  })
  @ApiResponse({
    status: 200,
    description: 'If an account exists for this email, a password reset link has been sent.',
  })
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto.email);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reset password with token',
    description:
      'Resets the user password using the provided reset token. Tokens are single-use and expire after 15 minutes.',
  })
  @ApiResponse({ status: 200, description: 'Password reset successful' })
  @ApiResponse({ status: 401, description: 'Invalid or expired reset token' })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto.token, dto.password);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current authenticated user' })
  @ApiResponse({ status: 200, description: 'User retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async me(@Req() req: any) {
    return this.authService.getMe(req.user.id);
  }
}
