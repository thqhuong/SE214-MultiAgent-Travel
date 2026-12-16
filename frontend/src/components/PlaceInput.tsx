import { useEffect, useState } from 'react';
import { planService } from '../services/planService';

type Place = Awaited<ReturnType<typeof planService.searchPlaces>>[number];

interface Props {
  id: string;
  value: string;
  placeholder: string;
  invalid: boolean;
  onChange: (query: string, province?: string) => void;
}

export function PlaceInput({ id, value, placeholder, invalid, onChange }: Props) {
  const [typing, setTyping] = useState(false);
  const [options, setOptions] = useState<Place[]>([]);
  const [active, setActive] = useState(-1);
  const [hint, setHint] = useState('');
  const open = options.length > 0;

  function dismiss() {
    setTyping(false);
    setOptions([]);
    setActive(-1);
    setHint('');
  }

  function choose(place: Place) {
    dismiss();
    onChange(place.name, place.province);
  }

  useEffect(() => {
    if (!typing || value.trim().length < 3) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const places = await planService.searchPlaces(value, controller.signal);
        if (controller.signal.aborted) return;
        setOptions(places.slice(0, 5));
        if (!places.length) setHint('Chưa có gợi ý. Bạn vẫn có thể nhập tên địa danh.');
      } catch {
        if (!controller.signal.aborted) setHint('Chưa tải được gợi ý. Bạn có thể nhập trực tiếp.');
      }
    }, 500);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, typing]);

  return (
    <div className="place-input">
      <input id={id} type="text" role="combobox" value={value} placeholder={placeholder}
        className={'form-input' + (invalid ? ' has-error' : '')} autoComplete="off"
        aria-invalid={invalid} aria-autocomplete="list" aria-expanded={open}
        aria-controls={open ? id + '-places' : undefined}
        aria-activedescendant={active >= 0 ? id + '-place-' + active : undefined}
        onChange={event => {
          setOptions([]);
          setActive(-1);
          setHint('');
          setTyping(true);
          onChange(event.target.value);
        }}
        onBlur={dismiss}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === 'Escape' && (open || hint)) {
            event.preventDefault();
            event.stopPropagation();
            dismiss();
          } else if (open && ['ArrowUp', 'ArrowDown'].includes(event.key)) {
            event.preventDefault();
            const next = event.key === 'ArrowDown' ? (active + 1) % options.length
              : active <= 0 ? options.length - 1 : active - 1;
            setActive(next);
            document.getElementById(id + '-place-' + next)?.scrollIntoView({ block: 'nearest' });
          } else if (event.key === 'Enter' && active >= 0 && options[active]) {
            event.preventDefault();
            choose(options[active]);
          }
        }}
      />
      {open && <ul role="listbox" id={id + '-places'} aria-label="Địa danh gợi ý">
        {options.map((place, index) => (
          <li role="option" key={place.place_id} id={id + '-place-' + index}
            aria-selected={active === index} onMouseDown={event => event.preventDefault()}
            onClick={() => choose(place)}>
            {place.name}{place.province !== place.name && <span> · {place.province}</span>}
          </li>
        ))}
      </ul>}
      {hint && <small role="status">{hint}</small>}
    </div>
  );
}
