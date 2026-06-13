import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type { Stage, Deal } from "@/types/deals";
import DealCard from "./DealCard";

interface Props {
  stage: Stage;
  deals: Deal[];
  onDelete?: (id: string) => void;
  onArchive?: (id: string) => void;
  onMarkContacted?: (id: string) => void;
  searchQuery?: string;
}

export default function Column({ stage, deals, onDelete, onArchive, onMarkContacted, searchQuery }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.id });

  return (
    <div className="flex flex-col min-w-[260px] max-w-[260px] shrink-0 lg:flex-1 lg:min-w-[150px] lg:max-w-none">
      {/* Column header */}
      <div className="flex items-center gap-2 mb-3 px-1">
        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${stage.color}`} />
        <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wide truncate">
          {stage.label}
        </h3>
        <span className={`ml-auto text-[11px] font-medium px-1.5 py-0.5 rounded-full shrink-0 ${
          deals.length > 0 ? "bg-blue-50 text-blue-600" : "bg-gray-100 text-gray-400"
        }`}>
          {deals.length}
        </span>
      </div>

      {/* Drop zone */}
      <div
        ref={setNodeRef}
        className={`flex-1 flex flex-col gap-2.5 rounded-2xl p-2.5 min-h-[120px] transition-[background-color,border-color,box-shadow] duration-150 ${
          isOver
            ? "bg-blue-50 border-2 border-dashed border-blue-400"
            : deals.length === 0
            ? "border-2 border-dashed border-gray-200 hover:border-blue-300 hover:bg-gray-50/60"
            : "bg-gray-100/60"
        }`}
      >
        <SortableContext items={deals.map((d) => d.id)} strategy={verticalListSortingStrategy}>
          {deals.map((deal, idx) => (
            <DealCard
              key={deal.id}
              deal={deal}
              cardIndex={idx}
              onDelete={onDelete}
              onArchive={onArchive}
              onMarkContacted={onMarkContacted}
              searchQuery={searchQuery}
            />
          ))}
        </SortableContext>
        {deals.length === 0 && (
          <div className="flex flex-col items-center justify-center gap-1.5 mt-6 select-none">
            <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
              isOver ? "border-blue-400 text-blue-400" : "border-gray-300 text-gray-300"
            }`}>
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <p className={`text-[11px] text-center leading-tight ${isOver ? "text-blue-400" : "text-gray-300"}`}>
              No deals here yet
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
