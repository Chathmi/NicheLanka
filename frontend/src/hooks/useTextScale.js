import { useEffect, useState } from 'react'

const TEXT_SCALE_KEY = 'nl_admin_text_scale'
const TEXT_SCALES = ['1', '1.125', '1.25']
const TEXT_SCALE_LABELS = ['100%', '112.5%', '125%']

function getTextScaleIndex() {
  const saved = localStorage.getItem(TEXT_SCALE_KEY)
  let i

  for (i = 0; i < TEXT_SCALES.length; i++) {
    if (saved === TEXT_SCALES[i]) {
      return i
    }
  }
  return 0
}

export function useTextScale() {
  const [index, setIndex] = useState(getTextScaleIndex)

  useEffect(function () {
    document.documentElement.dataset.textScale = TEXT_SCALES[index]
    localStorage.setItem(TEXT_SCALE_KEY, TEXT_SCALES[index])
  }, [index])

  function decrease() {
    setIndex(function (current) {
      if (current > 0) {
        return current - 1
      }
      return current
    })
  }

  function increase() {
    setIndex(function (current) {
      if (current < TEXT_SCALES.length - 1) {
        return current + 1
      }
      return current
    })
  }

  return {
    label: TEXT_SCALE_LABELS[index],
    decreaseDisabled: index === 0,
    increaseDisabled: index === TEXT_SCALES.length - 1,
    decrease: decrease,
    increase: increase
  }
}
