import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { UserProfile, MfaChallenge } from 'simplifi-sdk';
import { apiLogin, apiSubmitMfa, apiLogout, apiGetAuthStatus } from './sdk';
import type { LoginResult } from './sdk';

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

interface AuthState {
  status:
    | 'restoring'
    | 'idle'
    | 'logging-in'
    | 'mfa-required'
    | 'authenticated'
    | 'error';
  error: string | null;
  profile: UserProfile | null;
  mfaInfo: MfaChallenge | null;
}

const initialState: AuthState = {
  status: 'restoring', // check server session before showing login
  error: null,
  profile: null,
  mfaInfo: null,
};

// ---------------------------------------------------------------------------
// Thunks
// ---------------------------------------------------------------------------

/** Check the server for an existing session (survives page refresh). */
export const restoreSession = createAsyncThunk<UserProfile>(
  'auth/restoreSession',
  async (_, { rejectWithValue }) => {
    try {
      const result = await apiGetAuthStatus();
      if (result.authenticated) {
        return result.profile;
      }
      return rejectWithValue('no-session');
    } catch {
      return rejectWithValue('no-session');
    }
  },
);

export const login = createAsyncThunk<
  LoginResult,
  { email: string; password: string }
>('auth/login', async ({ email, password }, { rejectWithValue }) => {
  try {
    return await apiLogin(email, password);
  } catch (err: unknown) {
    return rejectWithValue(
      err instanceof Error ? err.message : 'Login failed',
    );
  }
});

export const submitMfa = createAsyncThunk<UserProfile, { code: string }>(
  'auth/submitMfa',
  async ({ code }, { rejectWithValue }) => {
    try {
      const result = await apiSubmitMfa(code);
      return result.profile;
    } catch (err: unknown) {
      return rejectWithValue(
        err instanceof Error ? err.message : 'MFA verification failed',
      );
    }
  },
);

export const logout = createAsyncThunk('auth/logout', async () => {
  await apiLogout();
});

// ---------------------------------------------------------------------------
// Slice
// ---------------------------------------------------------------------------

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    // Restore session
    builder
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.status = 'authenticated';
        state.profile = action.payload;
      })
      .addCase(restoreSession.rejected, (state) => {
        state.status = 'idle';
      });

    // Login
    builder
      .addCase(login.pending, (state) => {
        state.status = 'logging-in';
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.error = null;
        if (action.payload.status === 'mfa-required') {
          state.status = 'mfa-required';
          state.mfaInfo = action.payload.mfaInfo;
        } else {
          state.status = 'authenticated';
          state.profile = action.payload.profile;
          state.mfaInfo = null;
        }
      })
      .addCase(login.rejected, (state, action) => {
        state.status = 'error';
        state.error = action.payload as string;
        state.mfaInfo = null;
      });

    // MFA
    builder
      .addCase(submitMfa.pending, (state) => {
        state.status = 'logging-in';
        state.error = null;
      })
      .addCase(submitMfa.fulfilled, (state, action) => {
        state.status = 'authenticated';
        state.profile = action.payload;
        state.mfaInfo = null;
        state.error = null;
      })
      .addCase(submitMfa.rejected, (state, action) => {
        state.status = 'error';
        state.error = action.payload as string;
        state.mfaInfo = null;
      });

    // Logout (reset to idle, not restoring — we know there's no session)
    builder
      .addCase(logout.fulfilled, () => ({ ...initialState, status: 'idle' as const }))
      .addCase(logout.rejected, () => ({ ...initialState, status: 'idle' as const }));
  },
});

export default authSlice.reducer;
