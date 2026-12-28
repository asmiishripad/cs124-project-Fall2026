import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import AccessoryComparison from './AccessoryComparison'
import { ACCESSORIES } from './accessories'

function pick(...ids: string[]) {
  return ids.map((id) => ACCESSORIES.find((item) => item.id === id)!)
}

describe('AccessoryComparison', () => {
  it('names the warmest when both have a warmth rating', () => {
    render(
      <AccessoryComparison
        noun="glove"
        items={pick('llbean-ultrawarm-mittens-w', 'black-diamond-guide-gloves')}
        onRemove={() => {}}
      />,
    )
    const comparison = screen.getByRole('region', { name: 'Glove comparison' })
    expect(comparison).toHaveTextContent("Warmest: Black Diamond Men's Guide Gloves.")
    expect(comparison).toHaveTextContent("Cheapest: L.L.Bean Women's Ultrawarm Mittens.")
  })

  it("tells same-named gear apart by Men's and Women's in the column headings", () => {
    render(
      <AccessoryComparison
        noun="boot"
        items={pick('llbean-snow-sneaker-5-m', 'llbean-snow-sneaker-5-w')}
        onRemove={() => {}}
      />,
    )
    const headings = screen.getAllByRole('columnheader').map((cell) => cell.textContent)
    expect(headings).toContainEqual(expect.stringContaining("L.L.Bean · Men'sSnow Sneaker 5"))
    expect(headings).toContainEqual(expect.stringContaining("L.L.Bean · Women'sSnow Sneaker 5"))
  })
})
