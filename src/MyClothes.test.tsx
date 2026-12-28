import { fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import MyClothes from './MyClothes'
import type { OwnedItem } from './wardrobe'

/** The screen with its clothes kept in state, as App does. */
function Clothes({ onShop = vi.fn() }: { onShop?: (category: string) => void }) {
  const [items, setItems] = useState<OwnedItem[]>([])
  return <MyClothes items={items} onChange={setItems} onShop={onShop} />
}

function myList() {
  return screen.getByRole('region', { name: /My clothes/ })
}

describe('My clothes', () => {
  it('puts the buttons to tap before the list, so a phone shows them first', () => {
    render(<Clothes />)
    const firstButton = screen.getByRole('button', { name: /^\+ Rain shell/ })
    expect(myList().compareDocumentPosition(firstButton)).toBe(Node.DOCUMENT_POSITION_PRECEDING)
  })

  it('explains what to do when empty, and offers a quick start', () => {
    render(<Clothes />)
    expect(screen.getByText(/Nothing here yet/)).toBeVisible()
    expect(screen.getByText(/picks\s+from these every day/)).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Add a typical set' }))
    for (const name of ['Winter puffer', 'Fleece', 'Hat', 'Gloves']) {
      expect(myList()).toHaveTextContent(name)
    }
  })

  it("shows Quick start's jacket as owned on its one-tap button, not as a second puffer", () => {
    render(<Clothes />)
    fireEvent.click(screen.getByRole('button', { name: 'Add a typical set' }))
    expect(screen.getByRole('button', { name: /^✓ Winter puffer/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    // Tapping it removes Quick start's puffer instead of adding another.
    fireEvent.click(screen.getByRole('button', { name: /^✓ Winter puffer/ }))
    const listed = within(myList()).getAllByRole('listitem')
    expect(listed.map((item) => item.textContent).join(' ')).not.toContain('puffer')
  })

  it('adds a layer or accessory with one tap, and removes it with another', () => {
    render(<Clothes />)
    fireEvent.click(screen.getByRole('button', { name: '+ Hat' }))
    expect(myList()).toHaveTextContent('Hat')
    expect(screen.getByRole('button', { name: '✓ Hat' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('status')).toHaveTextContent('Added Hat.')

    fireEvent.click(screen.getByRole('button', { name: '✓ Hat' }))
    expect(within(myList()).queryAllByRole('listitem')).toHaveLength(0)
    expect(screen.getByRole('status')).toHaveTextContent('Removed Hat.')
  })

  it('shows "Added …" right in the box you tapped, so you can see it worked', () => {
    render(<Clothes />)
    fireEvent.click(screen.getByRole('button', { name: '+ Hat' }))
    const accessories = screen.getByRole('group', { name: 'Accessories and rain gear' })
    expect(within(accessories).getByText(/^Added Hat\./)).toBeVisible()
    const layers = screen.getByRole('group', { name: 'Layers' })
    expect(within(layers).queryByText(/Added/)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: '+ Fleece' }))
    expect(within(layers).getByText(/^Added Fleece\./)).toBeVisible()
    expect(within(accessories).queryByText(/Added/)).not.toBeInTheDocument()
  })

  it('keeps the add-by-name form folded away until you open it', () => {
    render(<Clothes />)
    expect(screen.getByLabelText('Jacket name')).not.toBeVisible()
    fireEvent.click(screen.getByText('Not listed? Add your jacket by name'))
    expect(screen.getByLabelText('Jacket name')).toBeVisible()
  })

  it('adds a whole winter wardrobe in five taps, no forms', () => {
    render(<Clothes />)
    for (const name of ['Winter puffer', 'Fleece', 'Hat', 'Gloves', 'Waterproof boots']) {
      fireEvent.click(screen.getByRole('button', { name: new RegExp(`^\\+ ${name}`) }))
    }
    expect(within(myList()).getAllByRole('listitem')).toHaveLength(5)
    expect(myList()).toHaveTextContent('warm to about 20°F · Water-resistant')

    fireEvent.click(screen.getByRole('button', { name: /^✓ Winter puffer/ }))
    expect(within(myList()).getAllByRole('listitem')).toHaveLength(4)
  })

  it('writes a brand rating without "about", since it is the brand\'s own number', () => {
    render(<Clothes />)
    fireEvent.change(screen.getByLabelText('Jacket name'), {
      target: { value: 'expedition men' },
    })
    fireEvent.click(screen.getByRole('button', { name: "+ Canada Goose Men's Expedition Parka" }))
    expect(myList()).toHaveTextContent('warm to -22°F · Water-resistant')
  })

  it("offers the app's own jacket, with checked specs, when the name you type matches it", () => {
    render(<Clothes />)
    fireEvent.change(screen.getByLabelText('Jacket name'), { target: { value: 'mcmurdo men' } })
    fireEvent.click(screen.getByRole('button', { name: "+ The North Face Men's McMurdo Parka" }))
    expect(myList()).toHaveTextContent("The North Face Men's McMurdo Parka")
    // Our estimate, so "about", like everywhere else in the app.
    expect(myList()).toHaveTextContent('warm to about 10°F · Waterproof')
    expect(screen.getByLabelText('Jacket name')).toHaveValue('')
  })

  it('adds a jacket you describe, without filling in any details for you', () => {
    render(<Clothes />)
    fireEvent.change(screen.getByLabelText('Jacket name'), {
      target: { value: 'North Face down parka' },
    })
    // Nothing is picked until you pick it.
    for (const label of ['Light', 'Medium', 'Heavy', 'Parka', 'Waterproof']) {
      expect(screen.getByRole('radio', { name: label })).not.toBeChecked()
    }

    fireEvent.click(screen.getByRole('radio', { name: 'Heavy' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Waterproof' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add jacket' }))
    expect(myList()).toHaveTextContent('North Face down parka')
    expect(myList()).toHaveTextContent('warm to about 5°F · Waterproof')
    expect(screen.getByRole('radio', { name: 'Heavy' })).not.toBeChecked()
  })

  it('says exactly what is missing instead of adding a half-described jacket', () => {
    render(<Clothes />)
    fireEvent.click(screen.getByRole('button', { name: 'Add jacket' }))
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Add its name and how warm it is and its rain protection.',
    )

    fireEvent.change(screen.getByLabelText('Jacket name'), { target: { value: 'My jacket' } })
    fireEvent.click(screen.getByRole('radio', { name: 'Medium' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add jacket' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Add its rain protection.')
    expect(within(myList()).queryAllByRole('listitem')).toHaveLength(0)
  })

  it("offers a web search for the jacket's specs, without filling anything in", () => {
    render(<Clothes />)
    expect(screen.queryByRole('link', { name: /Search the web/ })).not.toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Jacket name'), {
      target: { value: 'Uniqlo Seamless Down Parka' },
    })
    const search = screen.getByRole('link', { name: /Search the web for its specs/ })
    expect(search).toHaveAttribute(
      'href',
      'https://www.google.com/search?q=Uniqlo%20Seamless%20Down%20Parka%20jacket%20temperature%20rating%20waterproof',
    )
    expect(search).toHaveAttribute('target', '_blank')
    expect(screen.getByRole('radio', { name: 'Parka' })).not.toBeChecked()
  })

  it('says each change is saved on this device, with no save button to press', () => {
    render(<Clothes />)
    fireEvent.click(screen.getByRole('button', { name: '+ Gloves' }))
    expect(screen.getByRole('status')).toHaveTextContent('Added Gloves. Saved on this device.')
    expect(myList()).toHaveTextContent('Saved on this device as you go')
    expect(screen.queryByRole('button', { name: /^Save/ })).not.toBeInTheDocument()
  })

  it("warns when this browser can't save", () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage is blocked.')
    })
    render(<Clothes />)
    fireEvent.click(screen.getByRole('button', { name: '+ Gloves' }))
    expect(screen.getByRole('status')).toHaveTextContent("won't let the app save")
    setItem.mockRestore()
  })

  it('has no shortcut to the outfit, so the two sections stay separate', () => {
    render(<Clothes />)
    fireEvent.click(screen.getByRole('button', { name: 'Add a typical set' }))
    expect(screen.queryByRole('button', { name: /outfit/i })).not.toBeInTheDocument()
  })

  it('removes an item with its × button', () => {
    render(<Clothes />)
    fireEvent.click(screen.getByRole('button', { name: 'Add a typical set' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remove Gloves' }))
    expect(within(myList()).getAllByRole('listitem')).toHaveLength(3)
  })

  it('scores how ready your clothes are for winter, and links to what is missing', () => {
    const onShop = vi.fn()
    render(<Clothes onShop={onShop} />)
    expect(screen.queryByRole('region', { name: 'Ready for winter?' })).not.toBeInTheDocument()

    // Quick start: a winter puffer, a fleece, a hat, and gloves; no boots.
    fireEvent.click(screen.getByRole('button', { name: 'Add a typical set' }))
    const readiness = screen.getByRole('region', { name: 'Ready for winter?' })
    expect(readiness).toHaveTextContent(/Ready for \d of 6 kinds of Champaign day/)
    const snowy = within(readiness).getByText('Snowy').closest('li')!
    expect(snowy).toHaveTextContent('Missing: waterproof boots')

    fireEvent.click(within(readiness).getByRole('button', { name: 'boots' }))
    expect(onShop).toHaveBeenCalledWith('boots')
  })
})
