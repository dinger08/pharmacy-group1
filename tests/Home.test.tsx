import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Home from '../src/routes/Home';
import { members } from '../src/data/members';

const EXPECTED = [
  ['Adjei Derrick Opare', '10341080'],
  ['Ofori Benjamin', '10346668'],
  ['Wisdom Addai', '10350559'],
  ['Nii Okaikoi Benedict Agotey', '10346657'],
  ['Audrey NanaYaa Nhyira Obeng', '10350665'],
  ['Grace Naa Akua Malm', '10343127'],
  ['Padmore Agyare Dankyi', '10343654'],
  ['Asamoah Adelaide', '10341325'],
  ['Joseph Afotey Agbeshie', '10346684'],
];

describe('Home page', () => {
  beforeEach(() => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    );
  });

  it('renders the services strip with all 6 services', () => {
    const section = screen.getByRole('region', { name: 'Our Pharmacy Services' });
    expect(within(section).getByText('Book a pharmacist consultation or a quick health check')).toBeInTheDocument();
    expect(within(section).getAllByRole('link', { name: /^Book / })).toHaveLength(6);
    expect(within(section).getByRole('link', { name: /View all services/ })).toHaveAttribute('href', '/services');
  });

  it('renders the Group 1 Members table with all 9 members in order', () => {
    expect(members).toHaveLength(9);
    const table = screen.getByRole('table', { name: /Group 1 members/i });
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['No.', 'Full Name', 'Student ID']);
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows.map((r) => within(r).getAllByRole('cell').map((c) => c.textContent))).toEqual(EXPECTED.map(([n, id], i) => [String(i + 1), n, id]));
  });

  it('puts the members table after the services strip (last section)', () => {
    const sections = document.querySelectorAll('section');
    expect(sections[0]).toHaveAttribute('aria-labelledby', 'services-heading');
    expect(sections[sections.length - 1]).toHaveAttribute('aria-labelledby', 'members-heading');
  });
});
