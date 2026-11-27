import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';
import { Button } from './ui/button';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error caught by Evently ErrorBoundary:', error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.href = '/';
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-background text-foreground">
          <div className="max-w-md w-full rounded-3xl border border-destructive/20 bg-card/90 backdrop-blur-xl p-8 shadow-2xl text-center space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto shadow-inner">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-black text-foreground">
                Kutilmagan xatolik yuz berdi
              </h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Dasturda noma'lum xatolik ro'y berdi. Iltimos sahifani qayta yangilang yoki bosh sahifaga o'ting.
              </p>
            </div>

            {this.state.error?.message && (
              <div className="p-3 rounded-xl bg-destructive/5 border border-destructive/10 text-left font-mono text-[11px] text-destructive overflow-x-auto max-h-32">
                {this.state.error.message}
              </div>
            )}

            <div className="flex items-center justify-center gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={this.handleReload}
                className="gap-2 rounded-xl text-xs h-10 px-4"
              >
                <RotateCcw className="w-4 h-4" />
                Qayta yuklash
              </Button>
              <Button
                size="sm"
                onClick={this.handleGoHome}
                className="gap-2 rounded-xl text-xs h-10 px-5 shadow-lg shadow-primary/20"
              >
                <Home className="w-4 h-4" />
                Bosh sahifa
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
