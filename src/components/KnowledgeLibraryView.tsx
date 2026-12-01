import React, { useMemo, useState } from 'react';
import { DownloadCloud, FolderPlus, Plus, Trash2 } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { computeCategoryProgress } from '../utils/analytics';
import { generateSafeId } from '../utils/validation';

export const KnowledgeLibraryView: React.FC = () => {
  const {
    categories,
    records,
    saveCategory,
    deleteCategory,
    importRecommendedCategories,
    pushToast,
  } = useWorkspace();

  const [newCategoryName, setNewCategoryName] = useState('');
  const [subInputs, setSubInputs] = useState<Record<string, string>>({});
  const [importing, setImporting] = useState(false);

  const rootCategories = useMemo(
    () => categories.filter((c) => !c.parentId).sort((a, b) => a.sortOrder - b.sortOrder),
    [categories]
  );

  const progressMap = useMemo(() => {
    const stats = computeCategoryProgress(categories, records);
    return new Map(stats.map((s) => [s.categoryId, s]));
  }, [categories, records]);

  const handleCreateRoot = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) {
      pushToast('error', 'Enter a category name first.');
      return;
    }
    await saveCategory(
      {
        id: generateSafeId('cat'),
        name: trimmed,
        parentId: '',
        sortOrder: rootCategories.length,
      },
      true
    );
    setNewCategoryName('');
  };

  const handleCreateSub = async (parentId: string) => {
    const trimmed = (subInputs[parentId] || '').trim();
    if (!trimmed) return;
    const siblingCount = categories.filter((c) => c.parentId === parentId).length;
    await saveCategory(
      {
        id: generateSafeId('sub'),
        name: trimmed,
        parentId,
        sortOrder: siblingCount,
      },
      true
    );
    setSubInputs((prev) => ({ ...prev, [parentId]: '' }));
  };

  const handleImportStarter = async () => {
    setImporting(true);
    try {
      await importRecommendedCategories();
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#202020]">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F5F5]">Knowledge Library</h1>
          <p className="text-sm text-[#A0A0A0] mt-1">
            Organize your AI/ML curriculum into custom domains and subcategories with automatic topic and hour aggregation.
          </p>
        </div>

        <button
          type="button"
          onClick={handleImportStarter}
          disabled={importing}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-[#151515] border border-[#2C2C2C] text-[#F5F5F5] hover:border-[#76FF03]/50 transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          <DownloadCloud className="w-4 h-4 text-[#76FF03]" />
          <span>{importing ? 'Importing...' : 'Import 7 Core AI/ML Domains'}</span>
        </button>
      </div>

      {/* Add custom top-level category */}
      <form
        onSubmit={handleCreateRoot}
        className="bg-[#151515] border border-[#242424] rounded-xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
      >
        <input
          type="text"
          aria-label="New main category name"
          value={newCategoryName}
          onChange={(e) => setNewCategoryName(e.target.value)}
          placeholder="Create custom main category (e.g., Reinforcement Learning, CUDA Programming)..."
          className="flex-1 px-3.5 py-2.5 text-sm rounded-lg bg-[#101010] border border-[#282828] text-[#F5F5F5] placeholder:text-[#5C5C5C]"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#76FF03] text-[#050505] hover:bg-[#A3FF12] transition-colors cursor-pointer whitespace-nowrap"
        >
          <FolderPlus className="w-4 h-4" />
          <span>Add Category</span>
        </button>
      </form>

      {/* Blank empty state */}
      {rootCategories.length === 0 ? (
        <div className="bg-[#151515] border border-[#242424] rounded-xl p-12 text-center space-y-3">
          <h2 className="text-base font-semibold text-[#F5F5F5]">Your Knowledge Library is blank</h2>
          <p className="text-sm text-[#A0A0A0] max-w-lg mx-auto">
            Create your own custom categories above, or load the standard 7-domain AI/ML structure (Programming, Mathematics, Data Science, Machine Learning, Deep Learning, Advanced AI, AI Engineering) in one click.
          </p>
          <button
            type="button"
            onClick={handleImportStarter}
            disabled={importing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#76FF03] text-[#050505] hover:bg-[#A3FF12] cursor-pointer mt-2"
          >
            <DownloadCloud className="w-4 h-4" />
            <span>Import 7 Core AI/ML Domains</span>
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {rootCategories.map((root) => {
            const subs = categories
              .filter((c) => c.parentId === root.id)
              .sort((a, b) => a.sortOrder - b.sortOrder);
            const stats = progressMap.get(root.id) ?? {
              studiedCount: 0,
              completedCount: 0,
              hours: 0,
              progressPercent: 0,
            };

            return (
              <section
                key={root.id}
                className="bg-[#151515] border border-[#242424] rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold text-[#F5F5F5]">{root.name}</h2>
                      <p className="text-xs font-mono tabular-nums text-[#A0A0A0] mt-1">
                        {stats.studiedCount} studied · {stats.completedCount} completed ·{' '}
                        <span className="text-[#76FF03]">{stats.hours}h</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteCategory(root.id)}
                      aria-label={`Delete category ${root.name}`}
                      className="p-1.5 text-[#777777] hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-[#A0A0A0]">
                      <span>Completion Progress</span>
                      <span className="font-mono tabular-nums text-[#F5F5F5]">{stats.progressPercent}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#222222] overflow-hidden">
                      <div
                        className="h-full bg-[#76FF03]"
                        style={{ width: `${stats.progressPercent}%` }}
                      />
                    </div>
                  </div>

                  {/* Subcategories list */}
                  <div className="divide-y divide-[#202020] border-t border-[#202020]">
                    {subs.length === 0 ? (
                      <p className="py-3 text-xs text-[#777777]">No subcategories yet.</p>
                    ) : (
                      subs.map((sub) => {
                        const subCount = records.filter(
                          (r) =>
                            r.subcategoryId === sub.id ||
                            r.subcategoryName.toLowerCase() === sub.name.toLowerCase()
                        ).length;
                        return (
                          <div key={sub.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                            <span className="text-[#E5E5E5]">{sub.name}</span>
                            <div className="flex items-center gap-3">
                              <span className="font-mono tabular-nums text-[#A0A0A0]">
                                {subCount} {subCount === 1 ? 'record' : 'records'}
                              </span>
                              <button
                                type="button"
                                onClick={() => deleteCategory(sub.id)}
                                aria-label={`Delete subcategory ${sub.name}`}
                                className="text-[#666666] hover:text-red-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Add subcategory inline */}
                <div className="flex items-center gap-2 pt-2 border-t border-[#222222]">
                  <input
                    type="text"
                    aria-label={`Add subcategory to ${root.name}`}
                    value={subInputs[root.id] || ''}
                    onChange={(e) =>
                      setSubInputs((prev) => ({ ...prev, [root.id]: e.target.value }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void handleCreateSub(root.id);
                      }
                    }}
                    placeholder="Add subcategory..."
                    className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-[#101010] border border-[#262626] text-[#F5F5F5] placeholder:text-[#5C5C5C]"
                  />
                  <button
                    type="button"
                    onClick={() => handleCreateSub(root.id)}
                    aria-label={`Add subcategory button for ${root.name}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#1E1E1E] border border-[#2E2E2E] text-[#F5F5F5] hover:border-[#76FF03]/50 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#76FF03]" />
                    <span>Add</span>
                  </button>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
