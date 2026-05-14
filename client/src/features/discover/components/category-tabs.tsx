import { formatCategoryLabel } from '../../../shared/utils/format-category-label'

type CategoryTabsProps = {
  categories: string[]
  activeCategory: string
  onSelectCategory: (category: string) => void
}

export function CategoryTabs({
  categories,
  activeCategory,
  onSelectCategory,
}: CategoryTabsProps) {
  return (
    <div className="tabs-panel">
      {categories.map((category) => (
        <button
          key={category}
          type="button"
          className={category === activeCategory ? 'tab active' : 'tab'}
          onClick={() => onSelectCategory(category)}
        >
          {formatCategoryLabel(category)}
        </button>
      ))}
    </div>
  )
}
