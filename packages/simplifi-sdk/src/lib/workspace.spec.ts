import { describe, it, expect, vi } from 'vitest';
import type { AxiosResponse } from 'axios';
import { Workspace } from './workspace.js';
import type { AuthenticatedRequestFn, PaginatedResponse } from './types.js';

/** Helper to build a mock paginated response. */
function mockPaginatedResponse<T>(
  resources: T[],
): AxiosResponse<PaginatedResponse<T>> {
  return {
    data: { resources, metaData: { nextLink: null } },
    status: 200,
    statusText: 'OK',
    headers: {},
    config: {} as never,
  };
}

describe('Workspace', () => {
  const DATASET_ID = 'ds-abc-123';

  function createWorkspace(
    request?: AuthenticatedRequestFn,
  ): Workspace {
    const mockRequest =
      request ?? vi.fn<AuthenticatedRequestFn>().mockResolvedValue(
        mockPaginatedResponse([]),
      );
    return new Workspace(DATASET_ID, mockRequest);
  }

  it('should expose the dataset id', () => {
    const ws = createWorkspace();
    expect(ws.id).toBe(DATASET_ID);
  });

  // ---------------------------------------------------------------------------
  // accounts
  // ---------------------------------------------------------------------------
  describe('accounts', () => {
    it('should return accounts from the API', async () => {
      const mockAccounts = [{ id: 'acc-1' }, { id: 'acc-2' }];
      const request = vi
        .fn<AuthenticatedRequestFn>()
        .mockResolvedValue(mockPaginatedResponse(mockAccounts));
      const ws = createWorkspace(request);

      const result = await ws.accounts();

      expect(result).toEqual(mockAccounts);
    });

    it('should pass the Qcs-Dataset-Id header', async () => {
      const request = vi
        .fn<AuthenticatedRequestFn>()
        .mockResolvedValue(mockPaginatedResponse([]));
      const ws = createWorkspace(request);

      await ws.accounts();

      expect(request).toHaveBeenCalledWith(
        expect.objectContaining({
          headers: expect.objectContaining({
            'Qcs-Dataset-Id': DATASET_ID,
          }),
        }),
      );
    });
  });

  // ---------------------------------------------------------------------------
  // transactions
  // ---------------------------------------------------------------------------
  describe('transactions', () => {
    it('should return transactions from the API', async () => {
      const mockTxns = [{ id: 'txn-1' }, { id: 'txn-2' }];
      const request = vi
        .fn<AuthenticatedRequestFn>()
        .mockResolvedValue(mockPaginatedResponse(mockTxns));
      const ws = createWorkspace(request);

      const result = await ws.transactions();

      expect(result).toEqual(mockTxns);
    });

    it('should pass the Qcs-Dataset-Id header', async () => {
      const request = vi
        .fn<AuthenticatedRequestFn>()
        .mockResolvedValue(mockPaginatedResponse([]));
      const ws = createWorkspace(request);

      await ws.transactions();

      expect(request).toHaveBeenCalledWith(
        expect.objectContaining({
          headers: expect.objectContaining({
            'Qcs-Dataset-Id': DATASET_ID,
          }),
        }),
      );
    });
  });

  // ---------------------------------------------------------------------------
  // categories
  // ---------------------------------------------------------------------------
  describe('categories', () => {
    it('should return categories from the API', async () => {
      const mockCats = [{ id: 'cat-1' }];
      const request = vi
        .fn<AuthenticatedRequestFn>()
        .mockResolvedValue(mockPaginatedResponse(mockCats));
      const ws = createWorkspace(request);

      const result = await ws.categories();

      expect(result).toEqual(mockCats);
    });

    it('should pass the Qcs-Dataset-Id header', async () => {
      const request = vi
        .fn<AuthenticatedRequestFn>()
        .mockResolvedValue(mockPaginatedResponse([]));
      const ws = createWorkspace(request);

      await ws.categories();

      expect(request).toHaveBeenCalledWith(
        expect.objectContaining({
          headers: expect.objectContaining({
            'Qcs-Dataset-Id': DATASET_ID,
          }),
        }),
      );
    });
  });

  // ---------------------------------------------------------------------------
  // tags
  // ---------------------------------------------------------------------------
  describe('tags', () => {
    it('should return tags from the API', async () => {
      const mockTags = [{ id: 'tag-1' }, { id: 'tag-2' }];
      const request = vi
        .fn<AuthenticatedRequestFn>()
        .mockResolvedValue(mockPaginatedResponse(mockTags));
      const ws = createWorkspace(request);

      const result = await ws.tags();

      expect(result).toEqual(mockTags);
    });

    it('should pass the Qcs-Dataset-Id header', async () => {
      const request = vi
        .fn<AuthenticatedRequestFn>()
        .mockResolvedValue(mockPaginatedResponse([]));
      const ws = createWorkspace(request);

      await ws.tags();

      expect(request).toHaveBeenCalledWith(
        expect.objectContaining({
          headers: expect.objectContaining({
            'Qcs-Dataset-Id': DATASET_ID,
          }),
        }),
      );
    });
  });
});
