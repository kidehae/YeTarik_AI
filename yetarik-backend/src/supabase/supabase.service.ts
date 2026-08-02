// import { Injectable } from '@nestjs/common';
// import { ConfigService } from '@nestjs/config';
// import { createClient, SupabaseClient } from '@supabase/supabase-js';

// @Injectable()
// export class SupabaseService {
//   private client: SupabaseClient;

//   constructor(private configService: ConfigService) {
//     const url = this.configService.get('SUPABASE_URL');
//     const key = this.configService.get('SUPABASE_SERVICE_ROLE_KEY');
//     this.client = createClient(url, key);
//   }

//   getClient(): SupabaseClient {
//     return this.client;
//   }
// }

import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class SupabaseService {
  private client: SupabaseClient;

  constructor(private configService: ConfigService) {
    const url = this.configService.get<string>('SUPABASE_URL');
    const key = this.configService.get<string>('SUPABASE_SERVICE_ROLE_KEY');

    if (!url || !key) {
      throw new Error('SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY missing from .env');
    }

    this.client = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: {
        // Explicitly bind global fetch to avoid Supabase auth-js connection wrapping issues
        fetch: (input, init) => fetch(input, init),
      },
    });
  }

  getClient(): SupabaseClient {
    return this.client;
  }
}