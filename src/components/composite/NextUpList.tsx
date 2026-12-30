import { cn } from '../../lib/utils';
import { Badge } from '../ui/Badge';
import { ArrowRight } from 'lucide-react';

interface NextUpListProps {
  tokens: number[];
  currentToken: number | null;
  maxVisible?: number;
  locale?: 'bn' | 'en';
}

export function NextUpList({
  tokens,
  currentToken,
  maxVisible = 5,
  locale = 'bn',
}: NextUpListProps) {
  const filteredTokens = tokens.filter((t) => t !== currentToken).slice(0, maxVisible);

  if (filteredTokens.length === 0) return null;

  return (
    <section className="px-6 py-4 sm:py-6 border-b border-neutral-200" aria-label={locale === 'bn' ? 'পরবর্তী টোকেনসমূহ' : 'Next Tokens'}>
      <div className="flex items-center gap-4 mb-3">
        <h3 className="text-body-lg font-semibold text-neutral-900 flex-1">
          {locale === 'bn' ? 'পরবর্তী:' : 'Next Up:'}
        </h3>
        {tokens.length > maxVisible && (
          <Badge variant="neutral" className="shrink-0">
            +{tokens.length - maxVisible} {locale === 'bn' ? 'আরো' : 'more'}
          </Badge>
        )}
      </div>

      <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2" role="list">
        {filteredTokens.map((token, index) => (
          <div
            key={token}
            className={cn(
              'flex flex-col items-center gap-1.5 px-4 py-3 min-w-[80px] bg-white rounded-lg border border-neutral-200 shadow-sm shrink-0 transition-all duration-fast',
              token === currentToken && 'ring-2 ring-primary'
            )}
            role="listitem"
            aria-current={token === currentToken ? 'true' : 'false'}
          >
            <div className="flex items-center gap-1">
              <span className="token-display text-h2 font-bold text-primary">{token}</span>
              {index === 0 && (
                <ArrowRight className="h-5 w-5 text-primary animate-pulse-soft" aria-hidden="true" />
              )}
            </div>
            <span className="text-caption text-neutral-500">
              {locale === 'bn' ? '#' : '#'}{token}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}