// import { Injectable, BadRequestException, UnauthorizedException } from '@nestjs/common';
// import { SupabaseService } from '../supabase/supabase.service';

// export interface AuthDto {
//   email: string;
//   password: string;
//   fullName?: string;
// }

// @Injectable()
// export class AuthService {
//   constructor(private readonly supabaseService: SupabaseService) {}

//   async signup(dto: AuthDto) {
//     const supabase = this.supabaseService.getClient();

//     const { data, error } = await supabase.auth.signUp({
//       email: dto.email,
//       password: dto.password,
//       options: {
//         data: {
//           full_name: dto.fullName || 'Student',
//         },
//       },
//     });

//     if (error) {
//      throw new BadRequestException(error.message || JSON.stringify(error));
//     }

//     return {
//       message: 'Signup successful!',
//       user: data.user,
//       accessToken: data.session?.access_token || null,
//     };
//   }

//   async login(dto: AuthDto) {
//     const supabase = this.supabaseService.getClient();

//     const { data, error } = await supabase.auth.signInWithPassword({
//       email: dto.email,
//       password: dto.password,
//     });

//     if (error) {
//       throw new UnauthorizedException('Invalid email or password');
//     }

//     return {
//       message: 'Login successful!',
//       accessToken: data.session.access_token,
//       user: data.user,
//     };
//   }
// }


import { Injectable, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

export interface AuthDto {
  email: string;
  password: string;
  fullName?: string;
}

@Injectable()
export class AuthService {
  constructor(private readonly supabaseService: SupabaseService) {}

 async signup(dto: AuthDto) {
  const supabase = this.supabaseService.getClient();

  // Use admin.createUser when running with SERVICE_ROLE_KEY
  const { data, error } = await supabase.auth.admin.createUser({
    email: dto.email,
    password: dto.password,
    email_confirm: true, // Automatically verifies the email so user can log in immediately
    user_metadata: {
      full_name: dto.fullName || 'Student',
    },
  });

  if (error) {
    console.error('--- SUPABASE ADMIN SIGNUP ERROR ---', error);
    throw new BadRequestException(error.message || error.status?.toString() || 'Signup failed');
  }

  return {
    message: 'User created successfully!',
    user: data.user,
  };
}
  async login(dto: AuthDto) {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email: dto.email,
      password: dto.password,
    });

    if (error) {
      console.error('Supabase Login Error:', error);
      throw new UnauthorizedException('Invalid email or password');
    }

    return {
      message: 'Login successful!',
      accessToken: data.session.access_token,
      user: data.user,
    };
  }
}