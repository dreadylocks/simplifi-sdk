import { createSlice, createAsyncThunk, type PayloadAction } from '@reduxjs/toolkit';
import type { Dataset, Account, Transaction, Category, Tag } from 'simplifi-sdk';
import { apiGet } from './sdk';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ResourceState<T> {
  data: T[];
  status: 'idle' | 'loading' | 'loaded' | 'error';
  error: string | null;
}

function emptyResource<T>(): ResourceState<T> {
  return { data: [], status: 'idle', error: null };
}

export interface SelectedItem {
  type: 'account' | 'transaction' | 'category' | 'tag';
  data: Record<string, unknown>;
}

interface WorkspaceState {
  workspaces: ResourceState<Dataset>;
  selectedWorkspaceId: string | null;
  accounts: ResourceState<Account>;
  transactions: ResourceState<Transaction>;
  categories: ResourceState<Category>;
  tags: ResourceState<Tag>;
  selectedItem: SelectedItem | null;
}

const initialState: WorkspaceState = {
  workspaces: emptyResource(),
  selectedWorkspaceId: null,
  accounts: emptyResource(),
  transactions: emptyResource(),
  categories: emptyResource(),
  tags: emptyResource(),
  selectedItem: null,
};

// ---------------------------------------------------------------------------
// Async thunks
// ---------------------------------------------------------------------------

export const loadWorkspaces = createAsyncThunk(
  'workspace/loadWorkspaces',
  async (_, { rejectWithValue }) => {
    try {
      return await apiGet<Dataset[]>('/api/workspaces');
    } catch (err: unknown) {
      return rejectWithValue(err instanceof Error ? err.message : 'Failed');
    }
  },
);

export const loadAccounts = createAsyncThunk(
  'workspace/loadAccounts',
  async (_, { rejectWithValue }) => {
    try {
      return await apiGet<Account[]>('/api/accounts');
    } catch (err: unknown) {
      return rejectWithValue(err instanceof Error ? err.message : 'Failed');
    }
  },
);

export const loadTransactions = createAsyncThunk(
  'workspace/loadTransactions',
  async (_, { rejectWithValue }) => {
    try {
      return await apiGet<Transaction[]>('/api/transactions');
    } catch (err: unknown) {
      return rejectWithValue(err instanceof Error ? err.message : 'Failed');
    }
  },
);

export const loadCategories = createAsyncThunk(
  'workspace/loadCategories',
  async (_, { rejectWithValue }) => {
    try {
      return await apiGet<Category[]>('/api/categories');
    } catch (err: unknown) {
      return rejectWithValue(err instanceof Error ? err.message : 'Failed');
    }
  },
);

export const loadTags = createAsyncThunk(
  'workspace/loadTags',
  async (_, { rejectWithValue }) => {
    try {
      return await apiGet<Tag[]>('/api/tags');
    } catch (err: unknown) {
      return rejectWithValue(err instanceof Error ? err.message : 'Failed');
    }
  },
);

// ---------------------------------------------------------------------------
// Slice
// ---------------------------------------------------------------------------

const workspaceSlice = createSlice({
  name: 'workspace',
  initialState,
  reducers: {
    selectWorkspace(state, action: PayloadAction<string>) {
      state.selectedWorkspaceId = action.payload;
      state.accounts = emptyResource();
      state.transactions = emptyResource();
      state.categories = emptyResource();
      state.tags = emptyResource();
      state.selectedItem = null;
    },
    selectItem(state, action: PayloadAction<SelectedItem>) {
      state.selectedItem = action.payload;
    },
    clearSelectedItem(state) {
      state.selectedItem = null;
    },
    resetAll() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    // Workspaces
    builder.addCase(loadWorkspaces.pending, (state) => {
      state.workspaces.status = 'loading';
    });
    builder.addCase(loadWorkspaces.fulfilled, (state, action) => {
      state.workspaces = { data: action.payload, status: 'loaded', error: null };
      if (action.payload.length > 0 && !state.selectedWorkspaceId) {
        state.selectedWorkspaceId = action.payload[0].id;
      }
    });
    builder.addCase(loadWorkspaces.rejected, (state, action) => {
      state.workspaces = { data: [], status: 'error', error: action.payload as string };
    });

    // Accounts
    builder.addCase(loadAccounts.pending, (state) => { state.accounts.status = 'loading'; });
    builder.addCase(loadAccounts.fulfilled, (state, action) => {
      state.accounts = { data: action.payload, status: 'loaded', error: null };
    });
    builder.addCase(loadAccounts.rejected, (state, action) => {
      state.accounts = { data: [], status: 'error', error: action.payload as string };
    });

    // Transactions
    builder.addCase(loadTransactions.pending, (state) => { state.transactions.status = 'loading'; });
    builder.addCase(loadTransactions.fulfilled, (state, action) => {
      state.transactions = { data: action.payload, status: 'loaded', error: null };
    });
    builder.addCase(loadTransactions.rejected, (state, action) => {
      state.transactions = { data: [], status: 'error', error: action.payload as string };
    });

    // Categories
    builder.addCase(loadCategories.pending, (state) => { state.categories.status = 'loading'; });
    builder.addCase(loadCategories.fulfilled, (state, action) => {
      state.categories = { data: action.payload, status: 'loaded', error: null };
    });
    builder.addCase(loadCategories.rejected, (state, action) => {
      state.categories = { data: [], status: 'error', error: action.payload as string };
    });

    // Tags
    builder.addCase(loadTags.pending, (state) => { state.tags.status = 'loading'; });
    builder.addCase(loadTags.fulfilled, (state, action) => {
      state.tags = { data: action.payload, status: 'loaded', error: null };
    });
    builder.addCase(loadTags.rejected, (state, action) => {
      state.tags = { data: [], status: 'error', error: action.payload as string };
    });
  },
});

export const { selectWorkspace, selectItem, clearSelectedItem, resetAll } = workspaceSlice.actions;
export default workspaceSlice.reducer;
