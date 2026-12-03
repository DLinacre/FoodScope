package site.lin4cre.foodscope.data

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "cached_products")
data class CachedProductEntity(
    @PrimaryKey val barcode: String,
    val productName: String?,
    val brand: String?,
    val reportJson: String,
    val cachedAtMs: Long,
)

@Entity(tableName = "scan_history")
data class ScanHistoryEntity(
    @PrimaryKey val barcode: String,
    val productName: String,
    val brand: String?,
    val overallScore: Int?,
    val bandLabel: String?,
    val reportJson: String,
    val scannedAtMs: Long,
)

@Entity(tableName = "favourites")
data class FavouriteEntity(
    @PrimaryKey val barcode: String,
    val productName: String,
    val brand: String?,
    val overallScore: Int?,
    val reportJson: String,
    val savedAtMs: Long,
)

@Dao
interface OffCacheDao {
    @Query("SELECT * FROM cached_products WHERE barcode = :barcode LIMIT 1")
    suspend fun getByBarcode(barcode: String): CachedProductEntity?

    @Query("SELECT * FROM cached_products ORDER BY cachedAtMs ASC LIMIT :limit")
    suspend fun getOldestCached(limit: Int): List<CachedProductEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(entity: CachedProductEntity)

    @Query("DELETE FROM cached_products")
    suspend fun clearAll()
}

@Dao
interface HistoryDao {
    @Query("SELECT * FROM scan_history ORDER BY scannedAtMs DESC LIMIT 50")
    fun observeHistory(): Flow<List<ScanHistoryEntity>>

    @Query("SELECT * FROM scan_history ORDER BY scannedAtMs DESC LIMIT 50")
    suspend fun getAllHistory(): List<ScanHistoryEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(entity: ScanHistoryEntity)

    @Query("DELETE FROM scan_history WHERE barcode NOT IN (SELECT barcode FROM scan_history ORDER BY scannedAtMs DESC LIMIT 50)")
    suspend fun trimToFifty()

    @Query("DELETE FROM scan_history")
    suspend fun clearAll()
}

@Dao
interface FavouriteDao {
    @Query("SELECT * FROM favourites ORDER BY savedAtMs DESC")
    fun observeFavourites(): Flow<List<FavouriteEntity>>

    @Query("SELECT * FROM favourites ORDER BY savedAtMs DESC")
    suspend fun getAllFavourites(): List<FavouriteEntity>

    @Query("SELECT EXISTS(SELECT 1 FROM favourites WHERE barcode = :barcode)")
    suspend fun isFavourite(barcode: String): Boolean

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(entity: FavouriteEntity)

    @Query("DELETE FROM favourites WHERE barcode = :barcode")
    suspend fun deleteByBarcode(barcode: String)

    @Query("DELETE FROM favourites")
    suspend fun clearAll()
}

@Database(
    entities = [CachedProductEntity::class, ScanHistoryEntity::class, FavouriteEntity::class],
    version = 1,
    exportSchema = true,
)
abstract class FoodScopeDatabase : RoomDatabase() {
    abstract fun offCacheDao(): OffCacheDao
    abstract fun historyDao(): HistoryDao
    abstract fun favouriteDao(): FavouriteDao

    companion object {
        @Volatile
        private var instance: FoodScopeDatabase? = null

        fun getInstance(context: Context): FoodScopeDatabase {
            return instance ?: synchronized(this) {
                instance ?: Room.databaseBuilder(
                    context.applicationContext,
                    FoodScopeDatabase::class.java,
                    "foodscope.db",
                ).build().also { instance = it }
            }
        }
    }
}
