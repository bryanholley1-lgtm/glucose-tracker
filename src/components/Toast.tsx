import { Check } from 'lucide-react'

export default function Toast({ message }: { message: string }) {
  return (
    <div className="toast" role="status">
      <span className="toast-icon">
        <Check size={16} strokeWidth={3} />
      </span>
      {message}
    </div>
  )
}
