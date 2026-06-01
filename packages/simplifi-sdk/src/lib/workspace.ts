import { unpaginate } from './paginator.js';
import type {
  Account,
  AuthenticatedRequestFn,
  Category,
  Tag,
  Transaction,
} from './types.js';

/**
 * A workspace (Quicken "dataset") scoped API surface.
 *
 * Created via {@link SimplifiClient.workspace}. All data methods
 * automatically attach the `Qcs-Dataset-Id` header and handle
 * pagination internally — consumers always receive the full array.
 *
 * @example
 * ```ts
 * const ws = await client.workspace();
 * const accounts = await ws.accounts();
 * const transactions = await ws.transactions();
 * ```
 */
export class Workspace {
  constructor(
    /** The dataset ID this workspace is scoped to. */
    public readonly id: string,
    private readonly _request: AuthenticatedRequestFn,
  ) {}

  /** Headers attached to every data request in this workspace. */
  private get _datasetHeaders(): Record<string, string> {
    return { 'Qcs-Dataset-Id': this.id };
  }

  /** Fetch all accounts in this workspace. */
  async accounts(): Promise<Account[]> {
    return unpaginate<Account>(
      this._request,
      '/accounts',
      this._datasetHeaders,
      { limit: '1000' },
    );
  }

  /** Fetch all transactions in this workspace. */
  async transactions(): Promise<Transaction[]> {
    return unpaginate<Transaction>(
      this._request,
      '/transactions',
      this._datasetHeaders,
      { limit: '1000' },
    );
  }

  /** Fetch all categories in this workspace. */
  async categories(): Promise<Category[]> {
    return unpaginate<Category>(
      this._request,
      '/categories',
      this._datasetHeaders,
      { limit: '1000' },
    );
  }

  /** Fetch all tags in this workspace. */
  async tags(): Promise<Tag[]> {
    return unpaginate<Tag>(
      this._request,
      '/tags',
      this._datasetHeaders,
      { limit: '1000' },
    );
  }
}
