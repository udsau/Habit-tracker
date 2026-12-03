import { memo, useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { Plus, GripVertical, Check, MoreVertical, Trash2, Lock } from 'lucide-react'
import {
  DndContext,
  DragOverlay,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable'
import HabitRow from './HabitRow'
import {
  getEffectiveWeekDates,
  getTodayKey,
  getWeeklyProgress,
  canToggleDay,
} from '../utils/habitMath'

// ─── Shared layout constants ──────────────────────────────────────────────────
const COL_NAME     = 220   // px — minimum habit name width (expands on wider screens)
const COL_DAY      = 44    // px — minimum day column width (expands up to 56px)
const COL_PROGRESS = 140   // px — minimum progress bar + score width (expands on wider screens)
const GAP          = 12    // px — column gap

const GRID_COLS = `minmax(${COL_NAME}px, 1.5fr) repeat(7, minmax(${COL_DAY}px, 56px)) minmax(${COL_PROGRESS}px, 1fr)`
const TABLE_MIN_WIDTH = COL_NAME + 7 * COL_DAY + COL_PROGRESS + 8 * GAP // 764px

const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const DAY_KEYS    = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

// ─── Mobile Card Component (< md screens): Single-day compact view ─────────────
const MobileHabitCard = memo(function MobileHabitCard({
  habit,
  selectedDayKey,
  selectedDate,
  isToday,
  isBeforeAccount,
  onToggleDay,
  onDelete,
  onUpdateGoal,
  weekDates,
  accountCreatedAt,
  referenceDate,
  isReadOnly,
}) {
  const [isEditingGoal, setIsEditingGoal] = useState(false)
  const [editGoalValue, setEditGoalValue] = useState(String(habit.goal))
  const [showMenu,      setShowMenu]      = useState(false)

  useEffect(() => {
    setEditGoalValue(String(habit.goal))
  }, [habit.goal])

  function handleSaveGoal() {
    setIsEditingGoal(false)
    const parsed = Math.min(7, Math.max(1, Number(editGoalValue) || habit.goal || 7))
    if (parsed !== habit.goal && onUpdateGoal) {
      onUpdateGoal(habit.id, parsed)
    }
  }

  function handleCancelGoal() {
    setIsEditingGoal(false)
    setEditGoalValue(String(habit.goal))
  }

  const { completed, goal, percent } =
    getWeeklyProgress(habit, weekDates, accountCreatedAt)

  const checked    = Boolean(habit.completedDays?.[selectedDayKey])
  const toggleable = !isReadOnly && !isBeforeAccount && selectedDate
    ? canToggleDay(selectedDate, accountCreatedAt, referenceDate)
    : false

  return (
    <div className="card-3d rounded-2xl p-3.5 flex items-center gap-3.5">
      {/* ── Left: Large single-day circular checkbox ── */}
      {isBeforeAccount ? (
        <div
          className="w-11 h-11 rounded-full well-3d flex items-center justify-center shrink-0 opacity-40"
          title="Before account creation"
        >
          <Lock size={15} className="text-[var(--color-text-muted)]" />
        </div>
      ) : isReadOnly ? (
        <div
          title={checked ? `${selectedDayKey} — Completed` : `${selectedDayKey} — Not completed`}
          className={`
            w-11 h-11 rounded-full border-2 flex items-center justify-center shrink-0 cursor-default
            ${checked
              ? 'btn-3d-accent text-on-accent'
              : isToday
                ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]/30 text-transparent'
                : 'border-[var(--color-border)] text-transparent opacity-60'
            }
          `}
        >
          <svg
            viewBox="0 0 12 12"
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="2,6 5,9 10,3" />
          </svg>
        </div>
      ) : (
        <button
          type="button"
          onClick={toggleable ? () => onToggleDay(habit.id, selectedDayKey) : undefined}
          disabled={!toggleable}
          aria-label={`Toggle ${habit.name} for ${selectedDayKey}`}
          title={toggleable ? `${selectedDayKey} — Tap to check` : `${selectedDayKey} — not editable`}
          className={`
            w-11 h-11 rounded-full border-2 flex items-center justify-center shrink-0
            transition-transform duration-150 active:scale-95
            ${!toggleable
              ? 'opacity-45 cursor-not-allowed '
                + (checked ? 'btn-3d-accent text-on-accent' : 'border-[var(--color-border)] bg-[var(--color-bg)]/60 text-transparent')
              : checked
                ? 'btn-3d-accent text-on-accent cursor-pointer'
                : isToday
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]/25 text-transparent hover:border-[var(--color-text-main)] cursor-pointer'
                  : 'border-[var(--color-border)] bg-[var(--color-bg)]/70 text-transparent hover:border-[var(--color-primary)] cursor-pointer'
            }
          `}
        >
          <svg
            viewBox="0 0 12 12"
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="2,6 5,9 10,3" />
          </svg>
        </button>
      )}

      {/* ── Middle: Title, weekly progress badge & slim bar ── */}
      <div className="flex-1 min-w-0 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <h3
            className="text-sm sm:text-base font-bold tracking-tight truncate text-[var(--color-text-main)]"
            title={habit.name}
          >
            {habit.name}
          </h3>

          {/* Inline Goal Edit or Weekly Progress Badge */}
          {isEditingGoal ? (
            <div className="flex items-center gap-1 well-3d px-2 py-0.5 rounded-lg border-[var(--color-primary)] shrink-0">
              <span className="text-[var(--color-text-muted)] text-xs font-semibold">{completed}/</span>
              <input
                type="number"
                min="1"
                max="7"
                autoFocus
                value={editGoalValue}
                onChange={e => setEditGoalValue(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') handleSaveGoal()
                  if (e.key === 'Escape') handleCancelGoal()
                }}
                onBlur={handleSaveGoal}
                className="w-5 bg-transparent text-xs text-[var(--color-text-main)] font-bold text-center outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <button
                type="button"
                onMouseDown={e => {
                  e.preventDefault()
                  handleSaveGoal()
                }}
                className="text-[var(--color-primary)] hover:text-[var(--color-text-main)] p-0.5 cursor-pointer"
                title="Save goal"
              >
                <Check size={13} strokeWidth={3} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={!isReadOnly && onUpdateGoal ? () => setIsEditingGoal(true) : undefined}
              disabled={isReadOnly || !onUpdateGoal}
              className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--color-primary-soft)]/35 text-[var(--color-text-main)] border border-[var(--color-border)] hover:bg-[var(--color-primary-soft)]/55 transition-colors shrink-0 cursor-pointer"
              title="Target days per week (tap to edit)"
            >
              {completed}/{goal} <span className="text-[var(--color-text-muted)]">• {percent}%</span>
            </button>
          )}
        </div>

        {/* Slim weekly progress bar (GPU scaleX — avoids layout reflow) */}
        <div className="w-full h-1.5 rounded-full progress-track overflow-hidden">
          <div
            className="w-full h-full rounded-full progress-fill origin-left transition-transform duration-250 ease-out"
            style={{ transform: `scaleX(${percent / 100})` }}
          />
        </div>
      </div>

      {/* ── Right: Subtle menu / tucked delete action ── */}
      {!isReadOnly && onDelete && (
        <div className="relative shrink-0 flex items-center">
          {showMenu ? (
            <div className="flex items-center gap-1 animate-fadeIn">
              <button
                type="button"
                onClick={() => onDelete(habit.id)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-danger text-white text-[11px] font-semibold shadow-sm cursor-pointer"
                title="Confirm delete"
              >
                <Trash2 size={12} strokeWidth={2.3} />
                Delete
              </button>
              <button
                type="button"
                onClick={() => setShowMenu(false)}
                className="px-2 py-1.5 rounded-xl text-[11px] font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowMenu(true)}
              className="p-1.5 rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-primary-soft)]/30 transition-colors cursor-pointer"
              aria-label={`Options for ${habit.name}`}
              title="Habit options"
            >
              <MoreVertical size={17} strokeWidth={2} />
            </button>
          )}
        </div>
      )}
    </div>
  )
})

// ─── Drag overlay preview ────────────────────────────────────────────────────
function RowPreview({ habit, weekDates, accountCreatedAt, width = TABLE_MIN_WIDTH }) {
  const { completed, goal, percent } =
    getWeeklyProgress(habit, weekDates, accountCreatedAt)

  return (
    <div
      className="grid items-center py-2 rounded-xl card-3d ring-1 ring-[var(--color-primary)]/30"
      style={{ gridTemplateColumns: GRID_COLS, columnGap: GAP, width }}
    >
      <div className="flex items-center gap-2 min-w-0 pr-3 pl-2">
        <div className="flex items-center justify-center text-[var(--color-primary)] shrink-0">
          <GripVertical size={16} strokeWidth={2} />
        </div>
        <span className="text-[var(--color-text-main)] text-sm font-medium truncate flex-1">{habit.name}</span>
      </div>

      {DAY_KEYS.map((day, i) => {
        const { date, isBeforeAccount } = weekDates[i] ?? {}
        const checked    = habit.completedDays[day]
        const toggleable = date ? canToggleDay(date, accountCreatedAt) : false

        if (isBeforeAccount) {
          return <div key={day} className="w-8 h-8" />
        }
        return (
          <div key={day} className="flex items-center justify-center">
            <div className={`
              w-8 h-8 rounded-full border-2 flex items-center justify-center
              ${!toggleable
                ? 'opacity-40 ' + (checked ? 'btn-3d-accent text-on-accent' : 'border-[var(--color-border)] text-transparent')
                : checked ? 'btn-3d-accent text-on-accent' : 'border-[var(--color-border)] text-transparent'}
            `}>
              <svg viewBox="0 0 12 12" className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="2,6 5,9 10,3" />
              </svg>
            </div>
          </div>
        )
      })}

      <div className="flex items-center gap-2 pr-2">
        <div className="flex-1 h-2 rounded-full progress-track overflow-hidden">
          <div className="h-full rounded-full bg-[var(--color-primary)]" style={{ width: `${percent}%` }} />
        </div>
        <span className="text-[var(--color-text-muted)] text-xs font-medium w-10 text-right">
          {completed}/{goal}
        </span>
      </div>
    </div>
  )
}

// ─── Main component ──────────────────────────────────────────────────────────
export default function HabitTable({
  habits,
  onToggleDay,
  onAddHabit,
  onDeleteHabit,
  onUpdateGoal,
  onReorder,
  accountCreatedAt,
  referenceDate = null,
  weekDates: propWeekDates = null,
  isReadOnly = false,
}) {
  const [newName,   setNewName]   = useState('')
  const [newGoal,   setNewGoal]   = useState('')
  const [activeId,  setActiveId]  = useState(null)
  const [dragWidth, setDragWidth] = useState(TABLE_MIN_WIDTH)
  const gridRef = useRef(null)

  // Enriched dates: [{date, isBeforeAccount}, ...] for Mon–Sun
  const weekDates = useMemo(
    () => propWeekDates || getEffectiveWeekDates(accountCreatedAt),
    [propWeekDates, accountCreatedAt]
  )
  const todayIdx = useMemo(
    () => (isReadOnly ? -1 : DAY_KEYS.indexOf(getTodayKey())),
    [isReadOnly]
  )

  // Mobile single-day selector state (defaults to today when in current week)
  const defaultMobileDayIdx = todayIdx >= 0
    ? todayIdx
    : Math.max(0, weekDates.findIndex(w => !w.isBeforeAccount))
  const [selectedDayIdx, setSelectedDayIdx] = useState(defaultMobileDayIdx)
  const touchStartRef = useRef(null)

  const weekStartKey = weekDates[0]?.date ? weekDates[0].date.toISOString().slice(0, 10) : ''
  useEffect(() => {
    setSelectedDayIdx(
      todayIdx >= 0
        ? todayIdx
        : Math.max(0, weekDates.findIndex(w => !w.isBeforeAccount))
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekStartKey, todayIdx, isReadOnly])

  const handleMobileTouchStart = useCallback((e) => {
    if (e.touches.length !== 1) return
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    }
  }, [])

  const handleMobileTouchEnd = useCallback((e) => {
    if (!touchStartRef.current || e.changedTouches.length === 0) return
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y
    touchStartRef.current = null

    // Only treat as horizontal day swipe when clearly horizontal (>45px)
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.2) return

    if (dx < 0) {
      // Swipe left → next day
      setSelectedDayIdx(prev => Math.min(6, prev + 1))
    } else {
      // Swipe right → previous day
      setSelectedDayIdx(prev => Math.max(0, prev - 1))
    }
  }, [])

  const selectedDayInfo    = weekDates[selectedDayIdx] ?? { date: null, isBeforeAccount: false }
  const selectedDayKey     = DAY_KEYS[selectedDayIdx] || 'Mon'
  const selectedDate       = selectedDayInfo.date
  const selectedIsToday    = selectedDayIdx === todayIdx
  const selectedIsEditable = useMemo(
    () =>
      !isReadOnly && !selectedDayInfo.isBeforeAccount && selectedDate
        ? canToggleDay(selectedDate, accountCreatedAt, referenceDate)
        : false,
    [isReadOnly, selectedDayInfo.isBeforeAccount, selectedDate, accountCreatedAt, referenceDate]
  )
  const selectedDateLabel = useMemo(
    () =>
      selectedDate
        ? selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })
        : selectedDayKey,
    [selectedDate, selectedDayKey]
  )

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { delay: 150, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  function handleDragStart({ active }) {
    if (isReadOnly) return
    if (gridRef.current) setDragWidth(gridRef.current.offsetWidth)
    setActiveId(active.id)
  }

  function handleDragEnd({ active, over }) {
    setActiveId(null)
    if (!isReadOnly && over && active.id !== over.id && onReorder) {
      const from = habits.findIndex(h => h.id === active.id)
      const to   = habits.findIndex(h => h.id === over.id)
      onReorder(arrayMove(habits, from, to))
    }
  }

  function handleAdd(e) {
    e.preventDefault()
    if (isReadOnly || !newName.trim() || !onAddHabit) return
    // Default to 7 days/wk if user leaves goal blank
    onAddHabit(newName.trim(), newGoal || '7')
    setNewName('')
    setNewGoal('')
  }

  const activeHabit = habits.find(h => h.id === activeId)

  // Table content rows
  const rowsContent = habits.length === 0 ? (
    <p className="text-muted text-sm text-center py-8">
      {isReadOnly ? 'No habits recorded for this week.' : 'No habits yet — add one below!'}
    </p>
  ) : (
    habits.map((habit, index) => (
      <HabitRow
        key={habit.id}
        habit={habit}
        onToggleDay={onToggleDay}
        onDelete={onDeleteHabit}
        onUpdateGoal={onUpdateGoal}
        todayIdx={todayIdx}
        weekDates={weekDates}
        accountCreatedAt={accountCreatedAt}
        referenceDate={referenceDate}
        isDragging={activeId === habit.id}
        isReadOnly={isReadOnly}
        isLast={index === habits.length - 1}
        gridTemplateColumns={GRID_COLS}
        gridGap={GAP}
      />
    ))
  )

  return (
    <>
      {/* ── Mobile Layout (< md): Single-day picker + compact habit cards ── */}
      <div
        className="md:hidden flex flex-col gap-3"
        onTouchStart={handleMobileTouchStart}
        onTouchEnd={handleMobileTouchEnd}
      >
        {/* Horizontal Day Picker Bar */}
        <div className="card-3d rounded-2xl p-3.5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm font-bold text-[var(--color-text-main)] tracking-tight truncate">
                {selectedDateLabel}
              </span>
              {selectedIsToday && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--color-primary-soft)]/45 text-[var(--color-primary)] border border-[var(--color-border)] shrink-0">
                  Today
                </span>
              )}
            </div>
            <span className="text-[11px] font-medium text-[var(--color-text-muted)] shrink-0">
              {selectedDayInfo.isBeforeAccount
                ? 'Before start'
                : isReadOnly
                  ? 'Read only'
                  : selectedIsEditable
                    ? 'Swipe or tap day'
                    : 'View only'}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {DAY_KEYS.map((day, i) => {
              const { date, isBeforeAccount } = weekDates[i] ?? { date: null, isBeforeAccount: false }
              const isSelected = i === selectedDayIdx
              const isToday    = i === todayIdx
              const letter     = DAY_LETTERS[i]

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDayIdx(i)}
                  aria-label={date ? date.toDateString() : day}
                  aria-pressed={isSelected}
                  className={`
                    flex flex-col items-center justify-center gap-0.5 py-2 rounded-xl transition-transform duration-150 active:scale-95 cursor-pointer
                    ${isSelected
                      ? 'btn-3d-accent text-on-accent'
                      : isBeforeAccount
                        ? 'well-3d opacity-45 text-[var(--color-text-muted)]'
                        : isToday
                          ? 'pill-3d text-[var(--color-text-main)] ring-1 ring-[var(--color-primary)]'
                          : 'well-3d text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]'
                    }
                  `}
                >
                  <span className={`text-[11px] font-bold ${isSelected ? 'text-on-accent' : ''}`}>
                    {letter}
                  </span>
                  <span className={`text-xs font-bold ${isSelected ? 'text-on-accent' : 'text-[var(--color-text-main)]'}`}>
                    {date ? date.getDate() : ''}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Compact Daily Habit Cards */}
        {habits.length === 0 ? (
          <div className="card-3d rounded-2xl p-8 text-center">
            <p className="text-muted text-sm">
              {isReadOnly ? 'No habits recorded for this week.' : 'No habits yet — add your first habit below!'}
            </p>
          </div>
        ) : (
          habits.map(habit => (
            <MobileHabitCard
              key={habit.id}
              habit={habit}
              selectedDayKey={selectedDayKey}
              selectedDate={selectedDate}
              isToday={selectedIsToday}
              isBeforeAccount={selectedDayInfo.isBeforeAccount}
              onToggleDay={onToggleDay}
              onDelete={onDeleteHabit}
              onUpdateGoal={onUpdateGoal}
              weekDates={weekDates}
              accountCreatedAt={accountCreatedAt}
              referenceDate={referenceDate}
              isReadOnly={isReadOnly}
            />
          ))
        )}

        {/* Mobile Add habit form */}
        {!isReadOnly && (
          <form
            onSubmit={handleAdd}
            className="card-3d rounded-2xl p-4 flex flex-col gap-2.5"
          >
            <p className="text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider">
              Add New Habit
            </p>
            <input
              type="text"
              placeholder="Habit name"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              className="well-3d rounded-xl px-4 py-2.5 text-sm text-[var(--color-text-main)] placeholder:text-[var(--color-text-muted)] outline-none focus:border-[var(--color-primary)] transition-colors"
            />
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 well-3d rounded-xl px-3 py-2 flex-1">
                <span className="text-xs text-[var(--color-text-muted)]">Goal:</span>
                <input
                  type="number"
                  placeholder="7"
                  value={newGoal}
                  min="1"
                  max="7"
                  onChange={e => setNewGoal(e.target.value)}
                  className="w-full bg-transparent text-sm text-[var(--color-text-main)] placeholder:text-[var(--color-text-muted)] outline-none text-center font-bold"
                />
                <span className="text-xs text-[var(--color-text-muted)]">days/wk</span>
              </div>
              <button
                type="submit"
                className="flex items-center justify-center gap-1.5 btn-3d-accent text-on-accent text-sm font-medium px-5 py-2.5 rounded-xl shrink-0 cursor-pointer"
              >
                <Plus size={16} strokeWidth={2.5} />
                Add
              </button>
            </div>
          </form>
        )}
      </div>

      {/* ── Desktop Layout (≥ md): Exact grid-table with sticky column ── */}
      <div className="hidden md:flex card-3d rounded-2xl p-4 sm:p-5 flex-col gap-3">
        {/* ── Table Container with ONE single horizontal scroll ──── */}
        <div className="overflow-x-auto scrollbar-subtle pb-2">
          {isReadOnly ? (
            <div className="relative w-full" style={{ minWidth: TABLE_MIN_WIDTH }}>
              {/* Header row */}
              <div
                className="grid items-stretch border-b border-[var(--color-border)]/70"
                style={{ gridTemplateColumns: GRID_COLS, columnGap: GAP }}
              >
                <div className="sticky left-0 z-20 bg-[var(--color-surface)] flex items-center pr-3 pb-2 border-r border-[var(--color-border)]/70">
                  <span className="text-[var(--color-text-muted)] text-xs font-semibold uppercase tracking-wider">
                    Habit
                  </span>
                </div>
                {DAY_LETTERS.map((letter, i) => {
                  const { date, isBeforeAccount } = weekDates[i] ?? {}
                  return (
                    <div key={i} className="flex flex-col items-center justify-center gap-0.5 py-1.5 z-10">
                      <span className={`text-xs font-bold ${
                        isBeforeAccount ? 'text-[var(--color-text-muted)]/25' : 'text-[var(--color-text-muted)]'
                      }`}>
                        {letter}
                      </span>
                      <span className={`text-xs ${
                        isBeforeAccount ? 'text-[var(--color-text-muted)]/25' : 'text-[var(--color-text-muted)]/65'
                      }`}>
                        {date ? date.getDate() : ''}
                      </span>
                    </div>
                  )
                })}
                <div className="flex items-center z-10 pl-1 pb-2">
                  <span className="text-[var(--color-text-muted)] text-xs font-semibold uppercase tracking-wider">
                    Progress
                  </span>
                </div>
              </div>

              {/* Static Rows */}
              {rowsContent}
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
            >
              {/* Grid region — header + rows (all within the same scroll wrapper) */}
              <div ref={gridRef} className="relative w-full" style={{ minWidth: TABLE_MIN_WIDTH }}>
                {/* Header row */}
                <div
                  className="grid items-stretch border-b border-[var(--color-border)]/70"
                  style={{ gridTemplateColumns: GRID_COLS, columnGap: GAP }}
                >
                  <div className="sticky left-0 z-20 bg-[var(--color-surface)] flex items-center pr-3 pb-2 border-r border-[var(--color-border)]/70">
                    <span className="text-[var(--color-text-muted)] text-xs font-semibold uppercase tracking-wider">
                      Habit
                    </span>
                  </div>
                  {DAY_LETTERS.map((letter, i) => {
                    const { date, isBeforeAccount } = weekDates[i] ?? {}
                    const isToday = i === todayIdx
                    return (
                      <div
                        key={i}
                        className={`flex flex-col items-center justify-center gap-0.5 py-1.5 z-10 ${
                          isToday ? 'bg-[var(--color-primary-soft)]/25 rounded-t-lg' : ''
                        }`}
                      >
                        <span className={`text-xs font-bold ${
                          isBeforeAccount ? 'text-[var(--color-text-muted)]/30'
                          : isToday       ? 'text-[var(--color-primary)] font-extrabold'
                          :                 'text-[var(--color-text-muted)]'
                        }`}>
                          {letter}
                        </span>
                        <span className={`text-xs ${
                          isBeforeAccount ? 'text-[var(--color-text-muted)]/30'
                          : isToday       ? 'text-[var(--color-primary)] font-bold'
                          :                 'text-[var(--color-text-muted)]/75'
                        }`}>
                          {date ? date.getDate() : ''}
                        </span>
                      </div>
                    )
                  })}
                  <div className="flex items-center z-10 pl-1 pb-2">
                    <span className="text-[var(--color-text-muted)] text-xs font-semibold uppercase tracking-wider">
                      Progress
                    </span>
                  </div>
                </div>

                {/* Sortable rows */}
                <SortableContext
                  items={habits.map(h => h.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {rowsContent}
                </SortableContext>
              </div>

              <DragOverlay>
                {activeHabit && (
                  <RowPreview
                    habit={activeHabit}
                    weekDates={weekDates}
                    accountCreatedAt={accountCreatedAt}
                    width={dragWidth}
                  />
                )}
              </DragOverlay>
            </DndContext>
          )}
        </div>

        {/* Add habit form (only visible when not read-only) */}
        {!isReadOnly && (
          <form
            onSubmit={handleAdd}
            className="flex items-center gap-2 pt-3 border-t border-[var(--color-border)]/70 w-full"
          >
            {/* Habit name — flex-1 so it fills remaining width */}
            <input
              type="text"
              placeholder="New habit name"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              className="flex-1 well-3d rounded-xl px-4 py-2 text-sm text-[var(--color-text-main)]
                         placeholder:text-[var(--color-text-muted)] outline-none
                         focus:border-[var(--color-primary)] transition-colors"
            />
            {/* Goal input — centered placeholder reads "days/wk"; typing replaces it with a number */}
            <input
              type="number"
              placeholder="days/wk"
              value={newGoal}
              min="1"
              max="7"
              onChange={e => setNewGoal(e.target.value)}
              className="w-20 well-3d rounded-xl px-3 py-2 text-sm text-[var(--color-text-main)] text-center
                         placeholder:text-[var(--color-text-muted)] placeholder:text-xs outline-none
                         focus:border-[var(--color-primary)] transition-colors shrink-0
                         [appearance:textfield]
                         [&::-webkit-inner-spin-button]:appearance-none
                         [&::-webkit-outer-spin-button]:appearance-none"
            />
            <button
              type="submit"
              className="flex items-center justify-center gap-1.5 btn-3d-accent
                         text-on-accent text-sm font-medium px-4 py-2 rounded-xl
                         shrink-0 cursor-pointer"
            >
              <Plus size={15} strokeWidth={2.5} />
              Add
            </button>
          </form>
        )}
      </div>
    </>
  )
}
