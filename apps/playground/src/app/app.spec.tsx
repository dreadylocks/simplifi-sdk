import { render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../store/auth-slice';
import workspaceReducer from '../store/workspace-slice';
import App from './app';

// Mock the session check endpoint (no server in unit tests)
beforeEach(() => {
  globalThis.fetch = vi.fn().mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({ authenticated: false }),
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

function renderApp() {
  const store = configureStore({
    reducer: { auth: authReducer, workspace: workspaceReducer },
  });
  return render(
    <Provider store={store}>
      <App />
    </Provider>,
  );
}

describe('App', () => {
  it('should render successfully', async () => {
    const { baseElement } = renderApp();
    await waitFor(() => {
      expect(baseElement).toBeTruthy();
    });
  });

  it('should show the login screen after session check', async () => {
    renderApp();
    await waitFor(() => {
      expect(screen.getByText(/Simplifi Playground/i)).toBeTruthy();
    });
  });
});
