-- Client changes go through the role-checked Next.js API. Keep SELECT for Realtime.
REVOKE INSERT, UPDATE, DELETE ON TABLE
  public."Event", public."EventMember", public."Expense", public."ExpenseShare", public."Participant"
FROM PUBLIC, anon, authenticated;
