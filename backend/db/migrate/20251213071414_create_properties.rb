class CreateProperties < ActiveRecord::Migration[7.1]
  def change
    create_table :properties do |t|
      t.string :attom_id, null: false
      t.string :apn
      t.jsonb :address_data
      t.jsonb :avm_data
      t.jsonb :financial_data
      t.datetime :last_fetched_at

      t.timestamps
    end

    # Primary lookup for ATTOM-backed requests
    add_index :properties, :attom_id, unique: true

    # Useful secondary lookup (county / title workflows)
    add_index :properties, :apn
  end
end
