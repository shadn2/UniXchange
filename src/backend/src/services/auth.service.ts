import bcrypt from 'bcrypt';
import { prisma } from '../config/database';
import { 
  generateOTP, 
  hashOTP, 
  verifyOTP, 
  getOTPExpiryDate, 
  isOTPExpired,
  generateTokenPair,
  verifyRefreshToken,
  generateAccessToken,
  sendOTPEmail,
  sendPasswordResetEmail,
} from '../utils';
import type { 
  RegisterInput, 
  LoginInput, 
  VerifyOTPInput,
  RefreshTokenInput,
  ResetPasswordInput,
} from '../validators';

// BCrypt salt rounds (12 is a good balance of security and speed)
const SALT_ROUNDS = 12;

// Custom error class for auth errors
export class AuthError extends Error {
  constructor(
    message: string,
    public statusCode: number = 400,
    public code?: string
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

/**
 * Check if an email domain is in the allowed list
 */
export const isAllowedDomain = async (email: string): Promise<boolean> => {
  const domain = email.split('@')[1]?.toLowerCase();
  
  if (!domain) {
    return false;
  }

  // Check if domain exists in allowed list
  const allowedDomain = await prisma.allowedDomain.findFirst({
    where: {
      domain: domain,
      isActive: true,
    },
  });

  return !!allowedDomain;
};

/**
 * Get all allowed domains (for displaying to users)
 */
export const getAllowedDomains = async () => {
  return prisma.allowedDomain.findMany({
    where: { isActive: true },
    select: { domain: true, description: true },
  });
};

/**
 * Register a new user
 */
export const register = async (input: RegisterInput) => {
  const { email, password, name } = input;

  // Check if domain is allowed
  const domainAllowed = await isAllowedDomain(email);
  if (!domainAllowed) {
    const allowedDomains = await getAllowedDomains();
    const domainList = allowedDomains.map((d: { domain: string }) => d.domain).join(', ');
    throw new AuthError(
      `Email domain not allowed. Please use an email from: ${domainList || 'No domains configured'}`,
      403,
      'DOMAIN_NOT_ALLOWED'
    );
  }

  // Check if user already exists
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    // If user exists but not verified, allow re-registration (update OTP)
    if (!existingUser.verified) {
      const otp = generateOTP();
      const otpHash = hashOTP(otp);
      const otpExpiresAt = getOTPExpiryDate();

      await prisma.user.update({
        where: { id: existingUser.id },
        data: {
          passwordHash: await bcrypt.hash(password, SALT_ROUNDS),
          fullName: name,
          otpHash,
          otpExpiresAt,
        },
      });

      // Send OTP email
      await sendOTPEmail(email, otp);

      return {
        message: 'Verification code sent to your email',
        email,
        requiresVerification: true,
      };
    }

    throw new AuthError('An account with this email already exists', 409, 'USER_EXISTS');
  }

  // Hash password
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  // Generate OTP
  const otp = generateOTP();
  const otpHash = hashOTP(otp);
  const otpExpiresAt = getOTPExpiryDate();

  // Create user
  await prisma.user.create({
    data: {
      email,
      passwordHash,
      fullName: name,
      otpHash,
      otpExpiresAt,
      verified: false,
    },
  });

  // Send OTP email
  await sendOTPEmail(email, otp);

  return {
    message: 'Verification code sent to your email',
    email,
    requiresVerification: true,
  };
};

/**
 * Verify email with OTP
 */
export const verifyEmail = async (input: VerifyOTPInput) => {
  const { email, otp } = input;

  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new AuthError('User not found', 404, 'USER_NOT_FOUND');
  }

  if (user.verified) {
    throw new AuthError('Email already verified', 400, 'ALREADY_VERIFIED');
  }

  if (!user.otpHash || !user.otpExpiresAt) {
    throw new AuthError('No OTP requested. Please register again.', 400, 'NO_OTP');
  }

  if (isOTPExpired(user.otpExpiresAt)) {
    throw new AuthError('OTP has expired. Please request a new one.', 400, 'OTP_EXPIRED');
  }

  if (!verifyOTP(otp, user.otpHash)) {
    throw new AuthError('Invalid OTP', 400, 'INVALID_OTP');
  }

  // Mark user as verified and clear OTP
  await prisma.user.update({
    where: { id: user.id },
    data: {
      verified: true,
      otpHash: null,
      otpExpiresAt: null,
    },
  });

  // Generate tokens for immediate login
  const tokens = generateTokenPair(user.id, user.email);

  // Store refresh token in database
  await prisma.refreshToken.create({
    data: {
      tokenId: tokens.refreshTokenId,
      userId: user.id,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    },
  });

  return {
    message: 'Email verified successfully',
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      verified: true,
    },
  };
};

/**
 * Resend OTP for email verification
 */
export const resendOTP = async (email: string) => {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new AuthError('User not found', 404, 'USER_NOT_FOUND');
  }

  if (user.verified) {
    throw new AuthError('Email already verified', 400, 'ALREADY_VERIFIED');
  }

  // Generate new OTP
  const otp = generateOTP();
  const otpHash = hashOTP(otp);
  const otpExpiresAt = getOTPExpiryDate();

  await prisma.user.update({
    where: { id: user.id },
    data: {
      otpHash,
      otpExpiresAt,
    },
  });

  // Send OTP email
  await sendOTPEmail(email, otp);

  return {
    message: 'New verification code sent to your email',
    email,
  };
};

/**
 * Login with email and password
 */
export const login = async (input: LoginInput) => {
  const { email, password } = input;

  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new AuthError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  // Verify password
  const passwordValid = await bcrypt.compare(password, user.passwordHash);
  if (!passwordValid) {
    throw new AuthError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  // Check if email is verified
  if (!user.verified) {
    // Send new OTP
    const otp = generateOTP();
    const otpHash = hashOTP(otp);
    const otpExpiresAt = getOTPExpiryDate();

    await prisma.user.update({
      where: { id: user.id },
      data: { otpHash, otpExpiresAt },
    });

    await sendOTPEmail(email, otp);

    throw new AuthError(
      'Email not verified. A new verification code has been sent.',
      403,
      'EMAIL_NOT_VERIFIED'
    );
  }

  // Generate tokens
  const tokens = generateTokenPair(user.id, user.email);

  // Store refresh token in database
  await prisma.refreshToken.create({
    data: {
      tokenId: tokens.refreshTokenId,
      userId: user.id,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    },
  });

  return {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      profileImageUrl: user.profileImageUrl,
      reputationScore: user.reputationScore,
      verified: user.verified,
    },
  };
};

/**
 * Refresh access token using refresh token
 */
export const refreshAccessToken = async (input: RefreshTokenInput) => {
  const { refreshToken } = input;

  // Verify the refresh token
  const payload = verifyRefreshToken(refreshToken);
  if (!payload) {
    throw new AuthError('Invalid or expired refresh token', 401, 'INVALID_TOKEN');
  }

  // Check if refresh token exists in database and is not revoked
  const storedToken = await prisma.refreshToken.findUnique({
    where: { tokenId: payload.tokenId },
    include: { user: true },
  });

  if (!storedToken || storedToken.revoked) {
    throw new AuthError('Refresh token has been revoked', 401, 'TOKEN_REVOKED');
  }

  if (new Date() > storedToken.expiresAt) {
    throw new AuthError('Refresh token has expired', 401, 'TOKEN_EXPIRED');
  }

  // Generate new access token
  const accessToken = generateAccessToken(storedToken.user.id, storedToken.user.email);

  return {
    accessToken,
    user: {
      id: storedToken.user.id,
      email: storedToken.user.email,
      fullName: storedToken.user.fullName,
    },
  };
};

/**
 * Logout - revoke refresh token
 */
export const logout = async (refreshToken: string) => {
  const payload = verifyRefreshToken(refreshToken);
  
  if (payload) {
    // Revoke the token
    await prisma.refreshToken.updateMany({
      where: { tokenId: payload.tokenId },
      data: { revoked: true },
    });
  }

  return { message: 'Logged out successfully' };
};

/**
 * Logout from all devices - revoke all refresh tokens for a user
 */
export const logoutAll = async (userId: string) => {
  await prisma.refreshToken.updateMany({
    where: { userId },
    data: { revoked: true },
  });

  return { message: 'Logged out from all devices' };
};

/**
 * Request password reset
 */
export const forgotPassword = async (email: string) => {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  // Always return success to prevent email enumeration
  if (!user) {
    return { message: 'If an account exists, a reset code has been sent' };
  }

  // Generate OTP for password reset
  const otp = generateOTP();
  const otpHash = hashOTP(otp);
  const otpExpiresAt = getOTPExpiryDate();

  await prisma.user.update({
    where: { id: user.id },
    data: { otpHash, otpExpiresAt },
  });

  await sendPasswordResetEmail(email, otp);

  return { message: 'If an account exists, a reset code has been sent' };
};

/**
 * Reset password with OTP
 */
export const resetPassword = async (input: ResetPasswordInput) => {
  const { email, otp, newPassword } = input;

  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new AuthError('Invalid reset request', 400, 'INVALID_REQUEST');
  }

  if (!user.otpHash || !user.otpExpiresAt) {
    throw new AuthError('No reset requested. Please request a password reset first.', 400, 'NO_RESET_REQUESTED');
  }

  if (isOTPExpired(user.otpExpiresAt)) {
    throw new AuthError('Reset code has expired. Please request a new one.', 400, 'OTP_EXPIRED');
  }

  if (!verifyOTP(otp, user.otpHash)) {
    throw new AuthError('Invalid reset code', 400, 'INVALID_OTP');
  }

  // Hash new password and update
  const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      otpHash: null,
      otpExpiresAt: null,
    },
  });

  // Revoke all refresh tokens (force re-login on all devices)
  await prisma.refreshToken.updateMany({
    where: { userId: user.id },
    data: { revoked: true },
  });

  return { message: 'Password reset successfully. Please log in with your new password.' };
};

/**
 * Get user by ID (for middleware)
 */
export const getUserByIdForAuth = async (userId: string) => {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      profileImageUrl: true,
      reputationScore: true,
      verified: true,
      createdAt: true,
      role: true,
    },
  });
};
