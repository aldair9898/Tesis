import * as React from "react"
import { Check } from "lucide-react"

interface CheckboxFormProps {
  id?: string
  checked?: boolean
  disabled?: boolean
  onCheckedChange?: (checked: boolean) => void
  className?: string
}

const CheckboxForm = React.forwardRef<HTMLInputElement, CheckboxFormProps>(
  ({ id, checked = false, disabled = false, onCheckedChange, className }, ref) => {
    return (
      <div style={{ position: 'relative', display: 'inline-block' }}>
        <input
          ref={ref}
          type="checkbox"
          id={id}
          checked={checked}
          disabled={disabled}
          onChange={(e) => onCheckedChange?.(e.target.checked)}
          style={{
            appearance: 'none',
            WebkitAppearance: 'none',
            width: '20px',
            height: '20px',
            minWidth: '20px',
            minHeight: '20px',
            borderWidth: '2px',
            borderStyle: 'solid',
            borderColor: checked ? '#3b82f6' : '#93c5fd',
            borderRadius: '8px',
            backgroundColor: checked ? '#3b82f6' : '#ffffff',
            cursor: disabled ? 'not-allowed' : 'pointer',
            outline: 'none',
            transition: 'all 0.2s ease',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            opacity: disabled ? 0.5 : 1,
          }}
          onMouseEnter={(e) => {
            if (!disabled && !checked) {
              (e.currentTarget as HTMLInputElement).style.borderColor = '#60a5fa'
            }
          }}
          onMouseLeave={(e) => {
            if (!disabled && !checked) {
              (e.currentTarget as HTMLInputElement).style.borderColor = '#93c5fd'
            }
          }}
        />
        {checked && (
          <Check
            size={14}
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              color: 'white',
              pointerEvents: 'none',
              strokeWidth: 3,
            }}
          />
        )}
      </div>
    )
  }
)

CheckboxForm.displayName = "CheckboxForm"

export { CheckboxForm }
