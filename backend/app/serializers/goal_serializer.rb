class GoalSerializer
  attr_reader :goal

  def initialize(goal)
    @goal = goal
  end

  def as_json
    {
      id: goal.id,
      period_type: goal.period_type,
      target_pnl: goal.target_pnl.to_s,
      start_date: goal.start_date&.iso8601,
      end_date: goal.end_date&.iso8601,
      created_at: goal.created_at&.iso8601,
      updated_at: goal.updated_at&.iso8601
    }
  end
end
