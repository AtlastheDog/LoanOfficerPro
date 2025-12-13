class AddProfileAndLimitsToUsers < ActiveRecord::Migration[7.1]
  def change
    add_column :users, :first_name, :string
    add_column :users, :last_name, :string

    add_column :users, :request_count, :integer, default: 0, null: false
    add_column :users, :max_requests, :integer, default: 360, null: false

    add_index :users, :request_count
  end
end
