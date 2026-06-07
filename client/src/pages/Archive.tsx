import DhikrLayout from "@/components/DhikrLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { Archive, BookOpen, FileText, Lightbulb, Search } from "lucide-react";
import { useState } from "react";
import { Link, useSearch } from "wouter";

export default function ArchivePage() {
  const searchStr = useSearch();
  const params = new URLSearchParams(searchStr);
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [debouncedQuery, setDebouncedQuery] = useState(params.get("q") ?? "");

  const { data, isLoading } = trpc.search.all.useQuery(
    { query: debouncedQuery },
    { enabled: debouncedQuery.length >= 1 }
  );

  const handleSearch = (val: string) => {
    setQuery(val);
    clearTimeout((window as any).__searchTimer);
    (window as any).__searchTimer = setTimeout(() => setDebouncedQuery(val), 400);
  };

  const hasResults =
    data && (data.meetings.length > 0 || data.recommendations.length > 0 || data.ideas.length > 0);

  return (
    <DhikrLayout>
      <div className="space-y-6 animate-fade-in-up">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Archive size={24} className="text-primary" />
            الأرشيف
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            ابحث في جميع الاجتماعات والتوصيات والأفكار
          </p>
        </div>

        {/* Search */}
        <div className="relative max-w-xl">
          <Search size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="ابحث هنا..."
            className="pr-10 h-12 text-base"
            autoFocus
          />
        </div>

        {/* Results */}
        {isLoading && debouncedQuery && (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 rounded-2xl" />
            ))}
          </div>
        )}

        {debouncedQuery && !isLoading && !hasResults && (
          <div className="text-center py-12 text-muted-foreground glass rounded-2xl">
            <Search size={40} className="mx-auto mb-3 opacity-30" />
            <p className="text-lg font-medium">لا توجد نتائج</p>
            <p className="text-sm mt-1">جرّب كلمات مختلفة</p>
          </div>
        )}

        {data && hasResults && (
          <div className="space-y-6">
            {/* Meetings */}
            {data.meetings.length > 0 && (
              <section>
                <h2 className="text-sm font-semibold text-muted-foreground mb-2 flex items-center gap-2">
                  <BookOpen size={14} />
                  الاجتماعات ({data.meetings.length})
                </h2>
                <div className="space-y-2">
                  {data.meetings.map((m) => (
                    <Link key={m.id} href={`/meetings/${m.id}`}>
                      <a className="block">
                        <Card className="glass border-border/50 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
                          <CardContent className="p-3">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                                <BookOpen size={14} className="text-primary" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{m.title}</p>
                                <p className="text-xs text-muted-foreground">
                                  {new Date(m.date).toLocaleDateString("ar-SA")} · {m.type}
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </a>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Recommendations */}
            {data.recommendations.length > 0 && (
              <section>
                <h2 className="text-sm font-semibold text-muted-foreground mb-2 flex items-center gap-2">
                  <FileText size={14} />
                  التوصيات ({data.recommendations.length})
                </h2>
                <div className="space-y-2">
                  {data.recommendations.map((r) => (
                    <Link key={r.id} href={`/recommendations/${r.id}`}>
                      <a className="block">
                        <Card className="glass border-border/50 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
                          <CardContent className="p-3">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                                <FileText size={14} className="text-primary" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{r.title}</p>
                                <p className="text-xs text-muted-foreground">
                                  {r.assignee && `${r.assignee} · `}{r.status}
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </a>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Ideas */}
            {data.ideas.length > 0 && (
              <section>
                <h2 className="text-sm font-semibold text-muted-foreground mb-2 flex items-center gap-2">
                  <Lightbulb size={14} />
                  الأفكار ({data.ideas.length})
                </h2>
                <div className="space-y-2">
                  {data.ideas.map((i) => (
                    <Link key={i.id} href="/ideas">
                      <a className="block">
                        <Card className="glass border-border/50 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
                          <CardContent className="p-3">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                                <Lightbulb size={14} className="text-primary" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{i.title}</p>
                                <p className="text-xs text-muted-foreground">{i.status}</p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </a>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {!debouncedQuery && (
          <div className="text-center py-16 text-muted-foreground">
            <Archive size={56} className="mx-auto mb-4 opacity-20" />
            <p className="text-lg font-medium">أرشيف الجمعية</p>
            <p className="text-sm mt-1">اكتب كلمة للبحث في جميع السجلات</p>
          </div>
        )}
      </div>
    </DhikrLayout>
  );
}
