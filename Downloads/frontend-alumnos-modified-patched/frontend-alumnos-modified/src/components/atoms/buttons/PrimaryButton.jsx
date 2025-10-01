
import React from 'react'
export default function PrimaryButton({ children, variant='primary', ...props }) {
  return <button className={['btn', variant==='primary'?'primary':'ghost'].join(' ')} {...props}>{children}</button>
}
