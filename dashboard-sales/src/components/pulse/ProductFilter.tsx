import { useId } from "react";
import { ChevronDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import "./ProductFilter.css";

type ProductOption = { value: string; label: string };

export function ProductFilter({ label = "Productos a contratar", options, selected, onChange }: {
  label?: string;
  options: ProductOption[];
  selected: string[];
  onChange: (values: string[]) => void;
}) {
  const id = useId();
  const choices = [...options, ...selected.filter(value => !options.some(option => option.value === value))
    .map(value => ({ value, label: value }))];
  const selectedLabel = choices.find(option => option.value === selected[0])?.label;
  const summary = selected.length > 1 ? `${selected.length} seleccionados` : selectedLabel ?? "Todos";

  return <div className="product-filter">
    <span id={id}>{label}</span>
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" className="product-filter-trigger" aria-labelledby={`${id} ${id}-value`}>
          <span id={`${id}-value`}>{summary}</span><ChevronDown size={14} aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" collisionPadding={12} originMotion={false} focusBackdrop={false}
        className="product-filter-options" aria-labelledby={id}>
        <button type="button" disabled={!selected.length} onClick={() => onChange([])}>Todos los productos</button>
        {choices.map(({ value, label: optionLabel }) => (
          <label key={value}>
            <input type="checkbox" checked={selected.includes(value)}
              onChange={event => onChange(event.target.checked ? [...selected, value] : selected.filter(item => item !== value))} />
            <span>{optionLabel}</span>
          </label>
        ))}
        {!choices.length && <p>Sin productos disponibles</p>}
      </PopoverContent>
    </Popover>
  </div>;
}
