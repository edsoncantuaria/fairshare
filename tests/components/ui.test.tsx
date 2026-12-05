import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { Text, View, Pressable } from 'react-native';
import { ThemeProvider, useTheme } from '../../src/theme/ThemeContext';
import { Ticket } from '../../src/components/Ticket';
import { darkTheme } from '../../src/theme/theme';
import { Stamp } from '../../src/components/Stamp';
import { AvatarTag } from '../../src/components/AvatarTag';
import { ConfirmModal } from '../../src/components/ConfirmModal';
import { ExpenseSplitPreview } from '../../src/components/ExpenseSplitPreview';
import { LanguageSelector } from '../../src/components/LanguageSelector';

function renderWithTheme(ui: React.ReactElement) {
  return render(<ThemeProvider>{ui}</ThemeProvider>);
}

describe('Ticket', () => {
  it('renders body and stub content', () => {
    const { getByText, getByTestId } = renderWithTheme(
      <Ticket testID="ticket" stub={<Text>Stub line</Text>}>
        <Text>Body line</Text>
      </Ticket>,
    );
    expect(getByTestId('ticket')).toBeTruthy();
    expect(getByText('Body line')).toBeTruthy();
    expect(getByText('Stub line')).toBeTruthy();
  });

  it('renders without stub', () => {
    const { getByText, queryByText } = renderWithTheme(
      <Ticket>
        <Text>Only body</Text>
      </Ticket>,
    );
    expect(getByText('Only body')).toBeTruthy();
    expect(queryByText('Stub line')).toBeNull();
  });
});

describe('Stamp', () => {
  it('renders uppercase label', () => {
    const { getByText } = renderWithTheme(<Stamp label="recebe" tone="receive" />);
    expect(getByText('RECEBE')).toBeTruthy();
  });

  it('renders settled stamp', () => {
    const { getByText } = renderWithTheme(<Stamp label="quitado" tone="settled" rotate />);
    expect(getByText('QUITADO')).toBeTruthy();
  });
});

describe('AvatarTag', () => {
  it('renders initials and name', () => {
    const { getByText } = renderWithTheme(
      <AvatarTag name="Ana Beatriz" color="#2E6F5E" showName />,
    );
    expect(getByText('AB')).toBeTruthy();
    expect(getByText('Ana Beatriz')).toBeTruthy();
  });

  it('renders single-name initials', () => {
    const { getByText } = renderWithTheme(<AvatarTag name="Zoe" color="#2E6F5E" />);
    expect(getByText('ZO')).toBeTruthy();
  });
});

describe('ConfirmModal', () => {
  it('calls confirm and cancel actions', () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    const { getByLabelText } = renderWithTheme(
      <ConfirmModal
        visible
        title="Delete expense"
        message="This cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        onConfirm={onConfirm}
        onCancel={onCancel}
        destructive
      />,
    );
    fireEvent.press(getByLabelText('Cancel'));
    fireEvent.press(getByLabelText('Delete'));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});

describe('ExpenseSplitPreview', () => {
  it('renders preview lines and total amounts', () => {
    const { getByText, getAllByText } = renderWithTheme(
      <ExpenseSplitPreview
        title="Split preview"
        lines={[
          { name: 'Alice', amount: '$10.00' },
          { name: 'Bob', amount: '$10.00' },
        ]}
        emptyLabel="None"
      />,
    );
    expect(getByText('Split preview')).toBeTruthy();
    expect(getByText('Alice')).toBeTruthy();
    expect(getByText('Bob')).toBeTruthy();
    expect(getAllByText('$10.00')).toHaveLength(2);
  });

  it('renders empty state', () => {
    const { getByText } = renderWithTheme(
      <ExpenseSplitPreview title="Split preview" lines={[]} emptyLabel="None" />,
    );
    expect(getByText('None')).toBeTruthy();
  });

  it('renders error state', () => {
    const { getByText } = renderWithTheme(
      <ExpenseSplitPreview title="Split preview" lines={[]} emptyLabel="None" error="Bad split" />,
    );
    expect(getByText('Bad split')).toBeTruthy();
  });
});

describe('LanguageSelector', () => {
  it('shows languages and reports selection', () => {
    const onChange = jest.fn();
    const { getByLabelText } = renderWithTheme(
      <LanguageSelector value="en" onChange={onChange} label="Choose your language" />,
    );
    const pt = getByLabelText('PT-BR Português (Brasil)');
    fireEvent.press(pt);
    expect(onChange).toHaveBeenCalledWith('pt-BR');
    expect(getByLabelText('EN English').props.accessibilityState).toMatchObject({ selected: true });
  });
});

import { formatMinor } from '../../src/domain/currencies';
import { TabIcon, TAB_ICON_NAMES } from '../../src/components/TabIcons';
import { computeSplit } from '../../src/domain/split';

describe('Balance row composition', () => {
  it('shows avatar, stamp and formatted amount', () => {
    const { getByText } = renderWithTheme(
      <View>
        <AvatarTag name="Maria Silva" color="#C85A32" showName />
        <Stamp label="deve" tone="owe" />
        <Text>{formatMinor(-1250, 'USD', 'en-US')}</Text>
      </View>,
    );
    expect(getByText('MS')).toBeTruthy();
    expect(getByText('Maria Silva')).toBeTruthy();
    expect(getByText('DEVE')).toBeTruthy();
    expect(getByText(formatMinor(-1250, 'USD', 'en-US'))).toBeTruthy();
  });
});

function ExpenseFormHarness() {
  const [amount, setAmount] = React.useState('30.00');
  const [mode, setMode] = React.useState<'equal' | 'parts'>('equal');
  const members = [
    { id: 'a', name: 'Alice' },
    { id: 'b', name: 'Bob' },
    { id: 'c', name: 'Cara' },
  ];
  const amountMinor = 3000;
  const shares =
    mode === 'parts'
      ? [
          { memberId: 'a', value: 2 },
          { memberId: 'b', value: 1 },
          { memberId: 'c', value: 1 },
        ]
      : members.map((m) => ({ memberId: m.id }));
  const result = computeSplit(
    amountMinor,
    members.map((m) => m.id),
    mode,
    shares,
    members.map((m) => m.id),
  );
  return (
    <View>
      <Text testID="mode">{mode}</Text>
      <Text testID="amount">{amount}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Set parts"
        onPress={() => setMode('parts')}
      >
        <Text>parts</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Set amount"
        onPress={() => setAmount('30.00')}
      >
        <Text>noop</Text>
      </Pressable>
      <ExpenseSplitPreview
        title="Split preview"
        lines={members.map((m) => ({
          name: m.name,
          amount: formatMinor(result.perMember[m.id], 'USD', 'en-US'),
        }))}
        emptyLabel="None"
      />
    </View>
  );
}

describe('Expense form preview', () => {
  it('updates preview when split mode changes', () => {
    const { getByLabelText, getAllByText, getByText, queryAllByText } = renderWithTheme(
      <ExpenseFormHarness />,
    );
    const equal = formatMinor(1000, 'USD', 'en-US');
    expect(getAllByText(equal).length).toBeGreaterThan(0);
    fireEvent.press(getByLabelText('Set parts'));
    // 30.00 split 2:1:1 => 15.00, 7.50, 7.50
    expect(getByText(formatMinor(1500, 'USD', 'en-US'))).toBeTruthy();
    expect(getAllByText(formatMinor(750, 'USD', 'en-US')).length).toBeGreaterThan(0);
    expect(queryAllByText(equal)).toHaveLength(0);
  });
});

describe('TabIcon', () => {
  it('renders 5 distinct icons with unique testIDs', () => {
    const { getByTestId } = renderWithTheme(
      <View>
        {TAB_ICON_NAMES.map((name) => (
          <TabIcon key={name} name={name} color="#1F1A17" />
        ))}
      </View>,
    );
    const ids = TAB_ICON_NAMES.map((name) => `tab-icon-${name}`);
    const nodes = ids.map((id) => getByTestId(id));
    expect(nodes).toHaveLength(5);
    // all testIDs unique
    expect(new Set(ids).size).toBe(5);
    // each icon renders a distinct element (different testID => different node)
    const unique = new Set(nodes.map((n) => n.props.testID));
    expect(unique.size).toBe(5);
  });
});

function DarkTicket() {
  const { setPreference } = useTheme();
  React.useEffect(() => {
    setPreference('dark');
  }, [setPreference]);
  return (
    <Ticket testID="ticket" stub={<Text>Stub</Text>}>
      <Text>Body</Text>
    </Ticket>
  );
}

describe('Ticket notches', () => {
  it('uses theme paper color for notches in dark mode', async () => {
    const { getByTestId, findByTestId } = render(
      <ThemeProvider>
        <DarkTicket />
      </ThemeProvider>,
    );
    const left = await findByTestId('ticket-notch-left');
    const right = getByTestId('ticket-notch-right');
    const leftStyles = Array.isArray(left.props.style) ? left.props.style : [left.props.style];
    const rightStyles = Array.isArray(right.props.style) ? right.props.style : [right.props.style];
    expect(leftStyles).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ backgroundColor: darkTheme.colors.paper }),
      ]),
    );
    expect(rightStyles).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ backgroundColor: darkTheme.colors.paper }),
      ]),
    );
  });
});
